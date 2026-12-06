import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { issueFast } from "@/server/fast";
import { currentOrNewUserId, sameOrigin } from "@/server/identity";

export const dynamic = "force-dynamic";

/** Starts the clock on the next FAST question. */
export async function POST() {
  if (!(await sameOrigin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const db = await getDb();
  const userId = await currentOrNewUserId(db);
  const result = await issueFast(db, userId, new Date());
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
