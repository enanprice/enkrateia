import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/** Raw bytes. Used for encrypted answer text. */
const bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array }>({
  dataType: () => "bytea",
  toDriver: (value) => value,
  fromDriver: (value) => Buffer.from(value),
});

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const categoryEnum = pgEnum("category", ["goals", "habits", "relationships", "fears", "values"]);
export const modeEnum = pgEnum("answer_mode", ["fast", "slow"]);
export const statusEnum = pgEnum("answer_status", ["issued", "submitted", "expired"]);
export const verdictEnum = pgEnum("feedback_verdict", ["agree", "partly", "disagree"]);
export const patternStatusEnum = pgEnum("pattern_status", ["candidate", "promoted"]);

/** Anonymous accounts: identified only by a hashed cookie token. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  region: text("region"),
  aiProcessingDefault: boolean("ai_processing_default").notNull().default(true),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const questions = pgTable("questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  category: categoryEnum("category").notNull(),
  text: text("text").notNull(),
  fastSeconds: integer("fast_seconds").notNull().default(15),
  slowUnlockMinutes: integer("slow_unlock_minutes").notNull().default(60),
  position: integer("position").notNull(),
  active: boolean("active").notNull().default(true),
});

/** A sitting. A new one starts after a period of inactivity. */
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    startedAt: ts("started_at").notNull(),
    lastActivityAt: ts("last_activity_at").notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId, t.lastActivityAt)]
);

/**
 * One row per (user, question, mode). The row is created when a FAST question
 * is issued, which starts the clock; the answer fills it in.
 *
 * Server truth: issued_at, deadline_at, received_at.
 * Client-reported (untrusted, weak signals): first_keystroke_at, edit_count, delete_count.
 */
export const answers = pgTable(
  "answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    questionId: uuid("question_id").notNull().references(() => questions.id),
    sessionId: uuid("session_id").notNull().references(() => sessions.id, { onDelete: "cascade" }),
    mode: modeEnum("mode").notNull(),
    status: statusEnum("status").notNull().default("issued"),
    textEnc: bytea("text_enc"),
    charCount: integer("char_count"),
    issuedAt: ts("issued_at").notNull(),
    deadlineAt: ts("deadline_at"),
    receivedAt: ts("received_at"),
    firstKeystrokeAt: ts("first_keystroke_at"),
    editCount: integer("edit_count"),
    deleteCount: integer("delete_count"),
    timedOut: boolean("timed_out").notNull().default(false),
    late: boolean("late").notNull().default(false),
    aiAllowed: boolean("ai_allowed").notNull().default(true),
    crisisFlag: boolean("crisis_flag").notNull().default(false),
  },
  (t) => [
    uniqueIndex("answers_user_question_mode_uq").on(t.userId, t.questionId, t.mode),
    index("answers_session_idx").on(t.sessionId),
  ]
);

export const comparisons = pgTable(
  "comparisons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fastAnswerId: uuid("fast_answer_id").notNull().references(() => answers.id, { onDelete: "cascade" }),
    slowAnswerId: uuid("slow_answer_id").notNull().references(() => answers.id, { onDelete: "cascade" }),
    resultJson: jsonb("result_json").notNull(),
    model: text("model").notNull(),
    promptVersion: text("prompt_version").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  // Doubles as the comparison cache.
  (t) => [uniqueIndex("comparisons_cache_uq").on(t.fastAnswerId, t.slowAnswerId, t.promptVersion, t.model)]
);

/** "Does this feel right?" Our accuracy signal. */
export const comparisonFeedback = pgTable("comparison_feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  comparisonId: uuid("comparison_id")
    .notNull()
    .unique()
    .references(() => comparisons.id, { onDelete: "cascade" }),
  verdict: verdictEnum("verdict").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const patterns = pgTable(
  "patterns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    theme: text("theme").notNull(),
    supportingComparisonIds: uuid("supporting_comparison_ids")
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    firstSeen: ts("first_seen").notNull(),
    lastSeen: ts("last_seen").notNull(),
    status: patternStatusEnum("status").notNull().default("candidate"),
  },
  (t) => [uniqueIndex("patterns_user_theme_uq").on(t.userId, t.theme)]
);

/** Every LLM call, for rate limiting and cost tracking. Holds no user content. */
export const llmCalls = pgTable(
  "llm_calls",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("llm_calls_user_idx").on(t.userId, t.createdAt)]
);
