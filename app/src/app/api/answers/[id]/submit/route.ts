import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { MAX_ANSWER_CHARS } from "@/lib/config";
import { supportFor } from "@/lib/support";
import { submitFast } from "@/server/fast";
import { currentUserId, sameOrigin } from "@/server/identity";

export const dynamic = "force-dynamic";

const Body = z.object({
  // Allow some slack over the limit; the server trims to MAX_ANSWER_CHARS.
  text: z.string().max(MAX_ANSWER_CHARS * 2),
  autoSubmitted: z.boolean(),
  firstKeystrokeOffsetMs: z.number().finite().optional(),
  editCount: z.number().int().nonnegative().optional(),
  deleteCount: z.number().int().nonnegative().optional(),
});

const STATUS = { not_found: 404, wrong_mode: 400, already_closed: 409 } as const;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  // Server clock first, before any other work.
  const receivedAt = new Date();
  if (!(await sameOrigin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const db = await getDb();
  const userId = await currentUserId(db);
  if (!userId) return NextResponse.json({ error: "no_session" }, { status: 401 });

  const result = await submitFast(db, userId, id, parsed.data, receivedAt);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: STATUS[result.error] });

  if (result.crisis) {
    const [user] = await db.select({ region: users.region }).from(users).where(eq(users.id, userId));
    return NextResponse.json({ ...result, support: supportFor(user?.region) });
  }
  return NextResponse.json(result);
}
