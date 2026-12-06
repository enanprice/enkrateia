import { describe, expect, it } from "vitest";
import { deadlineFor, evaluateSubmission, firstKeystrokeAt, isStillOpen } from "@/lib/deadline";

const issued = new Date("2026-12-06T10:00:00.000Z");
const deadline = deadlineFor(issued, 15);
const at = (ms: number) => new Date(deadline.getTime() + ms);

describe("deadlineFor", () => {
  it("adds the question's seconds to the issue time", () => {
    expect(deadline.toISOString()).toBe("2026-12-06T10:00:15.000Z");
  });
});

describe("evaluateSubmission", () => {
  it("manual submit before the deadline is on time", () => {
    expect(evaluateSubmission({ deadlineAt: deadline, receivedAt: at(-5000), autoSubmitted: false, graceMs: 1500 }))
      .toEqual({ late: false, timedOut: false });
  });

  it("manual submit landing inside the grace window is not a timeout", () => {
    expect(evaluateSubmission({ deadlineAt: deadline, receivedAt: at(1200), autoSubmitted: false, graceMs: 1500 }))
      .toEqual({ late: false, timedOut: false });
  });

  it("exactly at deadline + grace is still accepted", () => {
    expect(evaluateSubmission({ deadlineAt: deadline, receivedAt: at(1500), autoSubmitted: false, graceMs: 1500 }).late)
      .toBe(false);
  });

  it("one millisecond past the grace window is late, and late counts as timed out", () => {
    expect(evaluateSubmission({ deadlineAt: deadline, receivedAt: at(1501), autoSubmitted: false, graceMs: 1500 }))
      .toEqual({ late: true, timedOut: true });
  });

  it("auto-submit at zero is a timeout but not late", () => {
    expect(evaluateSubmission({ deadlineAt: deadline, receivedAt: at(300), autoSubmitted: true, graceMs: 1500 }))
      .toEqual({ late: false, timedOut: true });
  });

  it("a submission hours later is late", () => {
    expect(evaluateSubmission({ deadlineAt: deadline, receivedAt: at(3 * 3600_000), autoSubmitted: false }).late)
      .toBe(true);
  });
});

describe("isStillOpen", () => {
  it("is open until deadline + grace, then closed", () => {
    expect(isStillOpen(deadline, at(1500), 1500)).toBe(true);
    expect(isStillOpen(deadline, at(1501), 1500)).toBe(false);
  });
});

describe("firstKeystrokeAt (client-reported, untrusted)", () => {
  it("adds the offset to the issue time", () => {
    expect(firstKeystrokeAt(issued, 2400, 16500)?.toISOString()).toBe("2026-12-06T10:00:02.400Z");
  });
  it("clamps negative and impossible offsets into the window", () => {
    expect(firstKeystrokeAt(issued, -50, 16500)?.getTime()).toBe(issued.getTime());
    expect(firstKeystrokeAt(issued, 999_999, 16500)?.getTime()).toBe(issued.getTime() + 16500);
  });
  it("returns null when not reported or not a number", () => {
    expect(firstKeystrokeAt(issued, undefined, 16500)).toBeNull();
    expect(firstKeystrokeAt(issued, Number.NaN, 16500)).toBeNull();
  });
});
