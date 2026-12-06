import path from "node:path";
import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import { QUESTION_SEED } from "./questions";

/**
 * One schema, two drivers:
 *   DATABASE_URL set   -> node-postgres (production). Run `npm run db:migrate` on deploy.
 *   DATABASE_URL empty -> PGlite, real Postgres embedded in-process, stored in ./.pglite.
 *                         Migrated and seeded automatically on first use.
 */

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

export const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle");

export async function seedQuestions(db: DB) {
  for (const q of QUESTION_SEED) {
    await db
      .insert(schema.questions)
      .values(q)
      .onConflictDoUpdate({
        target: schema.questions.slug,
        set: { text: q.text, category: q.category, position: q.position },
      });
  }
}

/** Fresh in-memory database, migrated and seeded. Used by tests. */
export async function createMemoryDb(): Promise<DB> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_DIR });
  await seedQuestions(db as unknown as DB);
  return db as unknown as DB;
}

async function connect(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return drizzle(new Pool({ connectionString: url }), { schema }) as unknown as DB;
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = drizzle(new PGlite(path.join(process.cwd(), ".pglite")), { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_DIR });
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.questions);
  if (count === 0) await seedQuestions(db as unknown as DB);
  return db as unknown as DB;
}

// Survive dev-server hot reloads: one connection per process.
const g = globalThis as unknown as { __enkDb?: Promise<DB> };
export function getDb(): Promise<DB> {
  g.__enkDb ??= connect();
  return g.__enkDb;
}

export { schema };
