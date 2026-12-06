import { and, asc, desc, eq, gt, isNull, sql } from "drizzle-orm";
import type { DB } from "@/db";
import { answers, questions, sessions, users } from "@/db/schema";
import { FAST_GRACE_MS, FAST_PER_SITTING, MAX_ANSWER_CHARS, SITTING_IDLE_MINUTES } from "@/lib/config";
import { detectCrisis } from "@/lib/crisis";
import { encryptText } from "@/lib/crypto";
import { deadlineFor, evaluateSubmission, firstKeystrokeAt, isStillOpen } from "@/lib/deadline";

/**
 * FAST flow. Every function takes `now` so tests control the clock;
 * route handlers pass `new Date()`.
 */

export type IssuedQuestion = {
  kind: "question";
  answerId: string;
  text: string;
  category: string;
  issuedAt: string;
  deadlineAt: string;
  /** Time left by the server's clock. The client counts down from this, so clock skew doesn't matter. */
  msRemaining: number;
  seconds: number;
  index: number;
  perSitting: number;
};

export type IssueResult =
  | IssuedQuestion
  | { kind: "sitting_done"; perSitting: number }
  | { kind: "bank_done" }
  | { kind: "paused" };

/** Reuse the current sitting, or start a new one after SITTING_IDLE_MINUTES of inactivity. */
export async function currentSession(db: DB, userId: string, now: Date) {
  const idleCutoff = new Date(now.getTime() - SITTING_IDLE_MINUTES * 60_000);
  const [open] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.userId, userId), gt(sessions.lastActivityAt, idleCutoff)))
    .orderBy(desc(sessions.lastActivityAt))
    .limit(1);
  if (open) return open;
  const [created] = await db.insert(sessions).values({ userId, startedAt: now, lastActivityAt: now }).returning();
  return created;
}

async function toIssued(db: DB, row: typeof answers.$inferSelect, now: Date): Promise<IssuedQuestion> {
  const [q] = await db.select().from(questions).where(eq(questions.id, row.questionId));
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(answers)
    .where(and(eq(answers.sessionId, row.sessionId), eq(answers.mode, "fast")));
  const deadline = row.deadlineAt!;
  return {
    kind: "question",
    answerId: row.id,
    text: q.text,
    category: q.category,
    issuedAt: row.issuedAt.toISOString(),
    deadlineAt: deadline.toISOString(),
    msRemaining: Math.max(0, deadline.getTime() - now.getTime()),
    seconds: q.fastSeconds,
    index: count,
    perSitting: FAST_PER_SITTING,
  };
}

/**
 * Issue the next FAST question and start its clock.
 *
 * The question text is only ever returned from here, so nobody can read a
 * question before its clock starts. A reload within the deadline returns the
 * same question and the same deadline, not a fresh clock.
 */
export async function issueFast(db: DB, userId: string, now: Date): Promise<IssueResult> {
  // 1. Anything already issued and unanswered?
  const [pending] = await db
    .select()
    .from(answers)
    .where(and(eq(answers.userId, userId), eq(answers.mode, "fast"), eq(answers.status, "issued")))
    .orderBy(desc(answers.issuedAt))
    .limit(1);

  if (pending) {
    if (isStillOpen(pending.deadlineAt!, now)) return toIssued(db, pending, now);
    // Abandoned (tab closed, connection lost): record it as a timeout with no text.
    await db
      .update(answers)
      .set({ status: "expired", timedOut: true })
      .where(and(eq(answers.id, pending.id), eq(answers.status, "issued")));
  }

  const session = await currentSession(db, userId, now);

  // 2. A crisis flag in this sitting pauses questions for the rest of it.
  const [flagged] = await db
    .select({ id: answers.id })
    .from(answers)
    .where(and(eq(answers.sessionId, session.id), eq(answers.crisisFlag, true)))
    .limit(1);
  if (flagged) return { kind: "paused" };

  // 3. Per-sitting cap.
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(answers)
    .where(and(eq(answers.sessionId, session.id), eq(answers.mode, "fast")));
  if (count >= FAST_PER_SITTING) return { kind: "sitting_done", perSitting: FAST_PER_SITTING };

  // 4. Next question this person hasn't had in FAST mode.
  const [next] = await db
    .select({ q: questions })
    .from(questions)
    .leftJoin(
      answers,
      and(eq(answers.questionId, questions.id), eq(answers.userId, userId), eq(answers.mode, "fast"))
    )
    .where(and(eq(questions.active, true), isNull(answers.id)))
    .orderBy(asc(questions.position))
    .limit(1);
  if (!next) return { kind: "bank_done" };

  // 5. Start the clock. The unique (user, question, mode) index stops two
  //    concurrent requests issuing the same question twice.
  const [row] = await db
    .insert(answers)
    .values({
      userId,
      questionId: next.q.id,
      sessionId: session.id,
      mode: "fast",
      status: "issued",
      issuedAt: now,
      deadlineAt: deadlineFor(now, next.q.fastSeconds),
    })
    .onConflictDoNothing()
    .returning();

  await db.update(sessions).set({ lastActivityAt: now }).where(eq(sessions.id, session.id));

  if (!row) return issueFast(db, userId, now); // lost a race; resume whatever won
  return toIssued(db, row, now);
}

export type SubmitInput = {
  text: string;
  autoSubmitted: boolean;
  firstKeystrokeOffsetMs?: number;
  editCount?: number;
  deleteCount?: number;
};

export type SubmitResult =
  | { ok: true; late: boolean; timedOut: boolean; crisis: boolean }
  | { ok: false; error: "not_found" | "wrong_mode" | "already_closed" };

const clampCount = (n: number | undefined) =>
  n == null || !Number.isFinite(n) ? null : Math.min(Math.max(0, Math.round(n)), 100_000);

export async function submitFast(
  db: DB,
  userId: string,
  answerId: string,
  input: SubmitInput,
  now: Date
): Promise<SubmitResult> {
  const [row] = await db
    .select()
    .from(answers)
    .where(and(eq(answers.id, answerId), eq(answers.userId, userId)));
  if (!row) return { ok: false, error: "not_found" };
  if (row.mode !== "fast") return { ok: false, error: "wrong_mode" };
  if (row.status !== "issued") return { ok: false, error: "already_closed" };

  const [q] = await db.select().from(questions).where(eq(questions.id, row.questionId));
  const [user] = await db.select().from(users).where(eq(users.id, userId));

  const { late, timedOut } = evaluateSubmission({
    deadlineAt: row.deadlineAt!,
    receivedAt: now,
    autoSubmitted: input.autoSubmitted,
  });

  const text = input.text.trim().slice(0, MAX_ANSWER_CHARS);
  const crisis = detectCrisis(text).flagged;

  // Only update if still open, so a double submit can't overwrite the first.
  const updated = await db
    .update(answers)
    .set({
      status: "submitted",
      textEnc: text ? encryptText(text, row.id) : null,
      charCount: text.length,
      receivedAt: now,
      firstKeystrokeAt: firstKeystrokeAt(row.issuedAt, input.firstKeystrokeOffsetMs, q.fastSeconds * 1000 + FAST_GRACE_MS),
      editCount: clampCount(input.editCount),
      deleteCount: clampCount(input.deleteCount),
      timedOut,
      late,
      crisisFlag: crisis,
      // Crisis answers never go to the AI.
      aiAllowed: !crisis && (user?.aiProcessingDefault ?? true),
    })
    .where(and(eq(answers.id, row.id), eq(answers.status, "issued")))
    .returning({ id: answers.id });
  if (updated.length === 0) return { ok: false, error: "already_closed" };

  await db.update(sessions).set({ lastActivityAt: now }).where(eq(sessions.id, row.sessionId));
  return { ok: true, late, timedOut, crisis };
}
