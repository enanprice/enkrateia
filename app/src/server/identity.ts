import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import type { DB } from "@/db";
import { users } from "@/db/schema";
import { hashToken, newToken } from "@/lib/crypto";

/**
 * Anonymous accounts. The cookie holds a random token; the database stores
 * only its SHA-256 hash. Clearing cookies means starting over, which the
 * privacy copy must say plainly.
 */

const COOKIE = "enk_session";
const MAX_AGE = 60 * 60 * 24 * 400; // the most browsers allow

export async function currentUserId(db: DB): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await db.select({ id: users.id }).from(users).where(eq(users.tokenHash, hashToken(token)));
  return row?.id ?? null;
}

/** Route handlers only: setting a cookie isn't allowed while rendering a page. */
export async function currentOrNewUserId(db: DB): Promise<string> {
  const existing = await currentUserId(db);
  if (existing) return existing;

  const token = newToken();
  const [row] = await db
    .insert(users)
    .values({ tokenHash: hashToken(token), region: await guessRegion() })
    .returning({ id: users.id });

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
  return row.id;
}

/** Best guess, used only to order support resources. Hosting geo header first, then browser language. */
export async function guessRegion(): Promise<string | null> {
  const h = await headers();
  const geo = h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry");
  if (geo && /^[A-Z]{2}$/i.test(geo)) return geo.toUpperCase();
  const lang = h.get("accept-language")?.split(",")[0] ?? "";
  const m = lang.match(/-([A-Za-z]{2})\b/);
  return m ? m[1].toUpperCase() : null;
}

/**
 * Reject cross-site POSTs. The cookie is SameSite=Lax and the API only takes
 * JSON, so this is defence in depth.
 */
export async function sameOrigin(): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  if (!origin) return true; // same-origin fetches from older browsers may omit it
  const host = h.get("x-forwarded-host") ?? h.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
