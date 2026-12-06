import { FAST_GRACE_MS } from "./config";

/**
 * FAST deadline rules. Pure functions: the server clock is passed in.
 *
 * - On time:     received <= deadline + grace.
 * - Late:        received >  deadline + grace. Stored, flagged, excluded from comparisons.
 * - Timed out:   the client auto-submitted at zero, or the answer was late.
 *
 * A manual submit that lands inside the grace window is NOT a timeout: the
 * person pressed Enter before zero and the network took the rest.
 */
export function evaluateSubmission(args: {
  deadlineAt: Date;
  receivedAt: Date;
  autoSubmitted: boolean;
  graceMs?: number;
}): { late: boolean; timedOut: boolean } {
  const grace = args.graceMs ?? FAST_GRACE_MS;
  const late = args.receivedAt.getTime() - args.deadlineAt.getTime() > grace;
  return { late, timedOut: args.autoSubmitted || late };
}

/** Can an issued-but-unanswered question still be resumed (e.g. after a reload)? */
export function isStillOpen(deadlineAt: Date, now: Date, graceMs = FAST_GRACE_MS): boolean {
  return now.getTime() <= deadlineAt.getTime() + graceMs;
}

export function deadlineFor(issuedAt: Date, seconds: number): Date {
  return new Date(issuedAt.getTime() + seconds * 1000);
}

/**
 * The client reports when the first keystroke happened as an offset from when
 * the question appeared. It's untrusted, so clamp it to the possible window.
 */
export function firstKeystrokeAt(issuedAt: Date, offsetMs: number | undefined, windowMs: number): Date | null {
  if (offsetMs == null || !Number.isFinite(offsetMs)) return null;
  const clamped = Math.min(Math.max(0, Math.round(offsetMs)), windowMs);
  return new Date(issuedAt.getTime() + clamped);
}
