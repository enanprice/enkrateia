// Upserts the question bank. Safe to run repeatedly.
import { getDb, seedQuestions } from "../src/db/index";
import { QUESTION_SEED } from "../src/db/questions";

await seedQuestions(await getDb());
console.log(`Seeded ${QUESTION_SEED.length} questions.`);
process.exit(0);
