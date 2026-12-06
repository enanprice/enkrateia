// Writes .env.local with a fresh encryption key, unless one already exists.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const path = new URL("../.env.local", import.meta.url);
const current = existsSync(path) ? readFileSync(path, "utf8") : "";
if (/^ANSWER_ENCRYPTION_KEY=.+/m.test(current)) {
  console.log(".env.local already has an encryption key. Leaving it alone.");
} else {
  const key = "v1:" + randomBytes(32).toString("base64");
  writeFileSync(path, current + (current && !current.endsWith("\n") ? "\n" : "") + `ANSWER_ENCRYPTION_KEY=${key}\n`);
  console.log("Wrote a new ANSWER_ENCRYPTION_KEY to .env.local. Back it up: answers can't be read without it.");
}
