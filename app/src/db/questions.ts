/**
 * Seed question bank.
 *
 * Rule: questions must be about stable things (goals, habits, relationships,
 * fears, values), never about the current moment ("how do you feel right
 * now?"). The SLOW answer comes at least an hour later, and a question about
 * the moment can change honestly in that time, which would show up as a
 * "shift" that is really just time passing.
 *
 * Slugs are permanent identifiers. Edit text freely; never reuse a slug for a
 * different question.
 */

type Seed = { slug: string; category: "goals" | "habits" | "relationships" | "fears" | "values"; text: string };

const bank: Seed[] = [
  { slug: "goals-year", category: "goals", text: "One thing you want to be better at a year from now." },
  { slug: "goals-unseen", category: "goals", text: "What would you try if nobody could see you fail?" },
  { slug: "goals-unwanted", category: "goals", text: "What are you working towards that you don’t actually want?" },
  { slug: "goals-success", category: "goals", text: "What does success look like to you?" },
  { slug: "goals-abandoned", category: "goals", text: "A goal you’ve quietly given up on." },

  { slug: "habits-drop", category: "habits", text: "A habit you’d drop tomorrow if it cost nothing." },
  { slug: "habits-avoid", category: "habits", text: "What do you do when you’re avoiding something?" },
  { slug: "habits-promise", category: "habits", text: "A promise to yourself you keep breaking." },
  { slug: "habits-bored", category: "habits", text: "What do you reach for when you’re bored?" },
  { slug: "habits-rest", category: "habits", text: "When you rest, you feel…" },

  { slug: "rel-honest", category: "relationships", text: "Who can you be completely honest with?" },
  { slug: "rel-opinion", category: "relationships", text: "Whose opinion of you matters too much?" },
  { slug: "rel-noticed", category: "relationships", text: "What do you want people to notice about you?" },
  { slug: "rel-apology", category: "relationships", text: "Who do you owe an apology?" },
  { slug: "rel-need", category: "relationships", text: "What do you pretend not to need from other people?" },

  { slug: "fears-wrong", category: "fears", text: "When something goes wrong, the first thing you tell yourself is…" },
  { slug: "fears-found-out", category: "fears", text: "What are you afraid people will find out about you?" },
  { slug: "fears-stupid", category: "fears", text: "What would you do if you weren’t scared of looking stupid?" },
  { slug: "fears-pretend", category: "fears", text: "What are you pretending not to know?" },
  { slug: "fears-control", category: "fears", text: "What in your life feels out of your hands?" },

  { slug: "values-gap", category: "values", text: "Something you say you value but don’t act on." },
  { slug: "values-discipline", category: "values", text: "Discipline means…" },
  { slug: "values-respect", category: "values", text: "I’d respect myself more if…" },
  { slug: "values-refuse", category: "values", text: "What would you refuse to do, even for a lot of money?" },
  { slug: "values-obliged", category: "values", text: "Something you only do because you feel you have to." },
];

/** Interleave categories so consecutive questions cover different ground. */
function interleave(seeds: Seed[]): Seed[] {
  const byCat = new Map<string, Seed[]>();
  for (const s of seeds) byCat.set(s.category, [...(byCat.get(s.category) ?? []), s]);
  const lists = [...byCat.values()];
  const out: Seed[] = [];
  for (let i = 0; out.length < seeds.length; i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

export const QUESTION_SEED = interleave(bank).map((q, i) => ({ ...q, position: i + 1 }));
