# enkrateia app

Users answer the same reflection question twice: **FAST** (15-second countdown, first reaction) and **SLOW** (an hour later, no limit). An LLM compares the pair. This is the **reactive self** next to the **considered self**; neither is treated as the "true" one.

TypeScript · Next.js 16 (App Router) · Postgres via Drizzle · zod · Vitest. Anthropic API comes in with the comparison engine.

## Run it

```bash
npm install
```

```bash
npm run setup
```

```bash
npm run dev
```

`setup` writes an answer-encryption key to `.env.local`. **Back that key up**: answers can't be decrypted without it.

With no `DATABASE_URL`, the app uses **PGlite** (real Postgres, embedded) in `./.pglite`, migrated and seeded on first use. Only one process can open `.pglite` at a time, so stop the dev server before inspecting it.

Production: set `DATABASE_URL` and `ANSWER_ENCRYPTION_KEY`, then:

```bash
npm run db:migrate && npm run db:seed && npm run build && npm start
```

```bash
npm test
```

## Status

| Phase | |
| --- | --- |
| 1. Scaffold, schema, seed bank | done |
| 2. FAST flow end to end | **done, awaiting review** |
| 3. SLOW flow and unlock rules | next |
| 4. Comparison engine, eval set, results and feedback | |
| 5. Pattern job and progress view | |
| 6. Export, delete-my-data, per-answer AI switch UI | |

## How FAST works

1. `POST /api/fast/issue` creates the answer row and starts the clock (`issued_at`, `deadline_at`). The question text is only ever sent from here, so nobody sees a question before its clock starts. A reload returns the same question and deadline.
2. The client counts down from the server's `msRemaining` (display only) and auto-submits at zero.
3. `POST /api/answers/:id/submit` stamps `received_at` with the server clock first, then:
   - **on time**: received ≤ deadline + `FAST_GRACE_MS` (1.5 s)
   - **late**: after that. Stored, flagged `late`, and excluded from comparisons
   - **timed out**: auto-submitted at zero, or late
4. The crisis check runs on every answer. If it triggers, the answer is flagged, blocked from AI, the sitting is paused, and support resources are shown.
5. Text is encrypted (AES-256-GCM, answer id bound as associated data) before it touches the database.

Abandoned questions (tab closed) are marked `expired` and timed out, with no text, the next time the user asks for a question.

## Rules in code

All tunables are in `src/lib/config.ts`: `FAST_DEFAULT_SECONDS`, `FAST_GRACE_MS`, `FAST_PER_SITTING`, `SLOW_UNLOCK_DEFAULT_MINUTES`, `SITTING_IDLE_MINUTES`, `PATTERN_MIN_PAIRS`, `PATTERN_MIN_DISTINCT_DAYS`.

Per-question overrides live on the `questions` row (`fast_seconds`, `slow_unlock_minutes`).

**Signal quality.** `issued_at`, `deadline_at` and `received_at` are server truth. `first_keystroke_at`, `edit_count` and `delete_count` are reported by the browser and can be faked. They are clamped to possible ranges and must be treated as weak signals. `edit_count` counts every input event; `delete_count` counts deletion events.

**Question bank** (`src/db/questions.ts`): stable traits only. A question about the current moment ("how do you feel right now?") can change honestly within the hour before the SLOW answer, which would look like a shift.

**Crisis check** (`src/lib/crisis.ts`): phrase matching, no AI, so it runs even when AI processing is off. It deliberately leans towards false positives. It misses misspellings and coded language. A model-based check can be added later on top of it, never instead of it. Review the support numbers in `src/lib/support.ts` before launch.

## Layout

```
src/lib/        config, deadline rules, crisis check, encryption, support resources
src/db/         schema (all tables, including later phases), question bank, connection
src/server/     FAST service (issue/submit), anonymous identity
src/app/        pages and API routes
src/components/ FAST screen, support screen, logo mark
tests/          deadline, crisis, crypto, FAST flow against in-memory Postgres
drizzle/        SQL migrations (generated: npm run db:generate)
```

## Known gaps

- Clearing cookies means a new anonymous account; the old answers become unreachable. The privacy copy needs to say this.
- No age gate yet. Needed before launch for under-13s and under-18s.
- `npm audit` reports a moderate esbuild advisory via drizzle-kit (dev tooling only, not shipped).
