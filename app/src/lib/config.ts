/** Product constants. Change them here, nowhere else. */

/** Default FAST countdown, when a question doesn't set its own. */
export const FAST_DEFAULT_SECONDS = 15;

/**
 * Extra time the server allows after the deadline, to absorb network delay.
 * A submission received after deadline + grace is stored but flagged `late`
 * and kept out of comparisons.
 */
export const FAST_GRACE_MS = 1500;

/** FAST questions per sitting. */
export const FAST_PER_SITTING = 5;

/** Minimum gap before the SLOW version of a question unlocks. */
export const SLOW_UNLOCK_DEFAULT_MINUTES = 60;

/** A sitting ends after this much inactivity. SLOW never unlocks in the same sitting. */
export const SITTING_IDLE_MINUTES = 30;

/** A theme becomes a PATTERN only after this many separate question pairs... */
export const PATTERN_MIN_PAIRS = 3;
/** ...spread over at least this many distinct days. */
export const PATTERN_MIN_DISTINCT_DAYS = 2;

export const MAX_ANSWER_CHARS = 1000;
