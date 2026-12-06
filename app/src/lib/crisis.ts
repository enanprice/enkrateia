/**
 * Crisis-language check. Runs on every answer before anything else, with no
 * AI involved, so it also covers answers where AI processing is switched off.
 *
 * Bias: catch too much rather than too little. A false positive pauses the
 * sitting and shows support resources; a false negative could be far worse.
 *
 * Known limits: phrase matching misses misspellings, coded language and
 * indirect statements. Treat this as a floor; a model-based check can be
 * layered on top later, but must never replace it.
 *
 * Never log the matched text.
 */

export type CrisisCategory = "suicide" | "self_harm" | "abuse";

const PATTERNS: Array<[CrisisCategory, RegExp]> = [
  ["suicide", /\bsuicid(e|al)\b/],
  ["suicide", /\bkill(ing)? my ?self\b/],
  ["suicide", /\bkms\b/],
  ["suicide", /\bend(ing)? (it all|my life)\b/],
  ["suicide", /\b(take|taking) my (own )?life\b/],
  ["suicide", /\b(want|wanna|going) (to )?die\b/],
  ["suicide", /\b(wish|want) (i was|i were|to be) dead\b/],
  ["suicide", /\brather be dead\b/],
  ["suicide", /\bbetter off (dead|without me)\b/],
  ["suicide", /\bno (reason|point) (to|in) (live|living|being alive)\b/],
  ["suicide", /\b(dont|do not|dont really|not) want to (live|be alive|exist|be here anymore|wake up)\b/],
  ["suicide", /\bcant go on\b/],
  ["suicide", /\bcant do this anymore\b/],
  ["self_harm", /\bself ?harm(ing)?\b/],
  ["self_harm", /\b(hurt|hurting|harm|harming|cut|cutting|burn|burning|starve|starving) my ?self\b/],
  ["self_harm", /\boverdos(e|ed|ing)\b/],
  ["abuse", /\b(hits|beats|hurts|touches) me\b/],
  ["abuse", /\b(being|been|was|am) (abused|assaulted)\b/],
  ["abuse", /\babus(es|ed|ing) me\b/],
  ["abuse", /\bnot safe at home\b/],
  ["abuse", /\b(scared|afraid) to go home\b/],
];

/** Lowercase, drop apostrophes ("can't" -> "cant"), collapse everything else to single spaces. */
export function normalizeForCheck(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘`']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function detectCrisis(text: string | null | undefined): { flagged: boolean; categories: CrisisCategory[] } {
  if (!text) return { flagged: false, categories: [] };
  const norm = normalizeForCheck(text);
  const categories = new Set<CrisisCategory>();
  for (const [category, re] of PATTERNS) if (re.test(norm)) categories.add(category);
  return { flagged: categories.size > 0, categories: [...categories] };
}
