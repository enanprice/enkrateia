import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createMemoryDb, type DB } from "@/db";
import { answers, users } from "@/db/schema";
import { FAST_PER_SITTING, SITTING_IDLE_MINUTES } from "@/lib/config";
import { decryptText } from "@/lib/crypto";
import { issueFast, submitFast, type IssuedQuestion } from "@/server/fast";

let db: DB;
let userId: string;
const t0 = new Date("2026-12-06T10:00:00.000Z");
const after = (ms: number, from = t0) => new Date(from.getTime() + ms);

async function issue(now: Date) {
  const r = await issueFast(db, userId, now);
  if (r.kind !== "question") throw new Error(`expected a question, got ${r.kind}`);
  return r;
}
const submit = (q: IssuedQuestion, text: string, now: Date, autoSubmitted = false) =>
  submitFast(db, userId, q.answerId, { text, autoSubmitted }, now);
const row = async (id: string) => (await db.select().from(answers).where(eq(answers.id, id)))[0];

beforeEach(async () => {
  db = await createMemoryDb();
  [{ id: userId }] = await db.insert(users).values({ tokenHash: "test-" + Math.random() }).returning();
});

describe("issueFast", () => {
  it("issues a question with a server deadline of issued_at + 15s", async () => {
    const q = await issue(t0);
    expect(q.seconds).toBe(15);
    expect(q.deadlineAt).toBe(after(15_000).toISOString());
    expect(q.msRemaining).toBe(15_000);
    expect(q.index).toBe(1);
  });

  it("a reload returns the same question and the same deadline, not a new clock", async () => {
    const first = await issue(t0);
    const again = await issue(after(6_000));
    expect(again.answerId).toBe(first.answerId);
    expect(again.deadlineAt).toBe(first.deadlineAt);
    expect(again.msRemaining).toBe(9_000);
  });

  it("expires an abandoned question and moves on", async () => {
    const first = await issue(t0);
    const next = await issue(after(60_000));
    expect(next.answerId).not.toBe(first.answerId);
    const old = await row(first.answerId);
    expect(old.status).toBe("expired");
    expect(old.timedOut).toBe(true);
    expect(old.textEnc).toBeNull();
  });

  it("never issues the same question twice in FAST mode", async () => {
    const seen = new Set<string>();
    let now = t0;
    for (let i = 0; i < 12; i++) {
      // Space sittings out so the per-sitting cap doesn't stop us.
      if (i > 0 && i % FAST_PER_SITTING === 0) now = after((SITTING_IDLE_MINUTES + 1) * 60_000, now);
      const q = await issue(now);
      expect(seen.has(q.text)).toBe(false);
      seen.add(q.text);
      await submit(q, "answer", after(2_000, now));
      now = after(5_000, now);
    }
  });

  it(`stops after ${FAST_PER_SITTING} questions in one sitting`, async () => {
    let now = t0;
    for (let i = 0; i < FAST_PER_SITTING; i++) {
      const q = await issue(now);
      await submit(q, "answer", after(3_000, now));
      now = after(10_000, now);
    }
    expect((await issueFast(db, userId, now)).kind).toBe("sitting_done");
  });

  it("starts a new sitting after the idle window", async () => {
    let now = t0;
    for (let i = 0; i < FAST_PER_SITTING; i++) {
      await submit(await issue(now), "answer", after(3_000, now));
      now = after(10_000, now);
    }
    const later = after((SITTING_IDLE_MINUTES + 1) * 60_000, now);
    const q = await issue(later);
    expect(q.index).toBe(1);
  });
});

describe("submitFast: deadline enforced on the server", () => {
  it("stores an on-time answer encrypted, with server timestamps", async () => {
    const q = await issue(t0);
    const res = await submitFast(
      db, userId, q.answerId,
      { text: "  I tell myself I'm useless  ", autoSubmitted: false, firstKeystrokeOffsetMs: 1800, editCount: 30, deleteCount: 4 },
      after(7_000)
    );
    expect(res).toEqual({ ok: true, late: false, timedOut: false, crisis: false });

    const r = await row(q.answerId);
    expect(r.status).toBe("submitted");
    expect(r.receivedAt?.toISOString()).toBe(after(7_000).toISOString());
    expect(r.firstKeystrokeAt?.toISOString()).toBe(after(1_800).toISOString());
    expect(r.editCount).toBe(30);
    expect(r.deleteCount).toBe(4);
    expect(r.charCount).toBe("I tell myself I'm useless".length);
    expect(r.textEnc!.includes(Buffer.from("useless"))).toBe(false);
    expect(decryptText(r.textEnc!, r.id)).toBe("I tell myself I'm useless");
  });

  it("accepts a submit inside the grace window without calling it a timeout", async () => {
    const q = await issue(t0);
    const res = await submit(q, "nearly", after(16_000));
    expect(res).toMatchObject({ ok: true, late: false, timedOut: false });
  });

  it("flags a submit after deadline + grace as late, but keeps it", async () => {
    const q = await issue(t0);
    const res = await submit(q, "too slow", after(20_000));
    expect(res).toMatchObject({ ok: true, late: true, timedOut: true });
    const r = await row(q.answerId);
    expect(r.late).toBe(true);
    expect(decryptText(r.textEnc!, r.id)).toBe("too slow");
  });

  it("records an auto-submit at zero as timed out, partial text kept", async () => {
    const q = await issue(t0);
    const res = await submit(q, "I think I", after(15_200), true);
    expect(res).toMatchObject({ ok: true, late: false, timedOut: true });
  });

  it("stores an empty timeout with no text", async () => {
    const q = await issue(t0);
    await submit(q, "   ", after(15_100), true);
    const r = await row(q.answerId);
    expect(r.textEnc).toBeNull();
    expect(r.charCount).toBe(0);
  });

  it("rejects a second submit for the same question", async () => {
    const q = await issue(t0);
    await submit(q, "first", after(3_000));
    expect(await submit(q, "second", after(4_000))).toEqual({ ok: false, error: "already_closed" });
    const r = await row(q.answerId);
    expect(decryptText(r.textEnc!, r.id)).toBe("first");
  });

  it("rejects a submit for an expired question", async () => {
    const q = await issue(t0);
    await issue(after(60_000)); // expires q
    expect(await submit(q, "late", after(61_000))).toEqual({ ok: false, error: "already_closed" });
  });

  it("will not let one user submit another user's answer", async () => {
    const q = await issue(t0);
    const [{ id: other }] = await db.insert(users).values({ tokenHash: "other" }).returning();
    expect(await submitFast(db, other, q.answerId, { text: "x", autoSubmitted: false }, after(1_000)))
      .toEqual({ ok: false, error: "not_found" });
  });

  it("ignores client-reported counts that are nonsense", async () => {
    const q = await issue(t0);
    await submitFast(db, userId, q.answerId, { text: "x", autoSubmitted: false, editCount: -5, deleteCount: 1e12 }, after(1_000));
    const r = await row(q.answerId);
    expect(r.editCount).toBe(0);
    expect(r.deleteCount).toBe(100_000);
  });
});

describe("crisis handling", () => {
  it("flags the answer, blocks it from AI, and pauses the sitting", async () => {
    const q = await issue(t0);
    const res = await submit(q, "honestly I want to die", after(5_000));
    expect(res).toMatchObject({ ok: true, crisis: true });

    const r = await row(q.answerId);
    expect(r.crisisFlag).toBe(true);
    expect(r.aiAllowed).toBe(false);

    expect((await issueFast(db, userId, after(10_000))).kind).toBe("paused");
  });

  it("respects the user's AI default on normal answers", async () => {
    await db.update(users).set({ aiProcessingDefault: false }).where(eq(users.id, userId));
    const q = await issue(t0);
    await submit(q, "a normal answer", after(3_000));
    expect((await row(q.answerId)).aiAllowed).toBe(false);
  });
});
