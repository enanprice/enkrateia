// Production migrations: `DATABASE_URL=... npm run db:migrate`
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { MIGRATIONS_DIR } from "../src/db/index";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL not set. In development, PGlite migrates itself on first use.");
  process.exit(0);
}
const pool = new Pool({ connectionString: url });
await migrate(drizzle(pool), { migrationsFolder: MIGRATIONS_DIR });
await pool.end();
console.log("Migrations applied.");
