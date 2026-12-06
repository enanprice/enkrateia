"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { IssueResult, IssuedQuestion } from "@/server/fast";
import type { RegionSupport } from "@/lib/support";
import { Support } from "./Support";

/**
 * FAST screen. The server owns the clock: it issues the deadline, and decides
 * whether an answer was on time. The countdown here is display only. It
 * counts down from the server's `msRemaining`, so a wrong device clock
 * doesn't matter, and auto-submits at zero.
 *
 * One <textarea> stays mounted for the whole sitting, and Start focuses it
 * inside the tap itself, so phone keyboards open and stay open.
 */

type Phase =
  | { k: "ready"; next: number; of: number | null }
  | { k: "loading" }
  | { k: "live"; q: IssuedQuestion }
  | { k: "saving"; q: IssuedQuestion }
  | { k: "sitting_done"; of: number }
  | { k: "bank_done" }
  | { k: "support"; regions: RegionSupport[] }
  | { k: "error"; message: string };

const URGENT_MS = 5000;

export function FastFlow({ supportRegions }: { supportRegions: RegionSupport[] }) {
  const [phase, setPhase] = useState<Phase>({ k: "ready", next: 1, of: null });
  const [secs, setSecs] = useState<number | null>(null);

  const input = useRef<HTMLTextAreaElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const firstKey = useRef<number | undefined>(undefined);
  const edits = useRef(0);
  const deletes = useRef(0);
  const sending = useRef(false);

  const start = useCallback(async () => {
    input.current?.focus({ preventScroll: true }); // inside the tap, for mobile keyboards
    setPhase({ k: "loading" });
    try {
      const res = await fetch("/api/fast/issue", { method: "POST" });
      if (!res.ok) throw new Error(`issue ${res.status}`);
      const r: IssueResult = await res.json();
      switch (r.kind) {
        case "question":
          if (input.current) input.current.value = "";
          firstKey.current = undefined;
          edits.current = 0;
          deletes.current = 0;
          sending.current = false;
          shownAt.current = performance.now();
          setPhase({ k: "live", q: r });
          return;
        case "sitting_done":
          return setPhase({ k: "sitting_done", of: r.perSitting });
        case "bank_done":
          return setPhase({ k: "bank_done" });
        case "paused":
          return setPhase({ k: "support", regions: supportRegions });
      }
    } catch {
      setPhase({ k: "error", message: "Couldn’t reach the server. Check your connection and try again." });
    }
  }, [supportRegions]);

  const submit = useCallback(async (q: IssuedQuestion, autoSubmitted: boolean) => {
    if (sending.current) return;
    sending.current = true;
    setPhase({ k: "saving", q });
    try {
      const res = await fetch(`/api/answers/${q.answerId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: input.current?.value ?? "",
          autoSubmitted,
          firstKeystrokeOffsetMs: firstKey.current,
          editCount: edits.current,
          deleteCount: deletes.current,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (body.crisis) return setPhase({ k: "support", regions: body.support ?? supportRegions });
      // 409: the server already closed it (e.g. it expired). Nothing to retry; move on.
      if (!res.ok && res.status !== 409) throw new Error(`submit ${res.status}`);
      if (q.index >= q.perSitting) setPhase({ k: "sitting_done", of: q.perSitting });
      else setPhase({ k: "ready", next: q.index + 1, of: q.perSitting });
    } catch {
      setPhase({ k: "error", message: "Your answer may not have saved. Check your connection and try again." });
    }
  }, [supportRegions]);

  // Display clock.
  useEffect(() => {
    if (phase.k !== "live") return;
    const q = phase.q;
    const total = q.seconds * 1000;
    let raf = 0;
    const tick = () => {
      const left = q.msRemaining - (performance.now() - shownAt.current);
      if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0, left / total)})`;
      setSecs(Math.max(0, Math.ceil(left / 1000)));
      if (left <= 0) return void submit(q, true);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [phase, submit]);

  const onInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    // Offset from when the question was ISSUED, not when this page showed it:
    // after a reload, the clock has already been running.
    if (firstKey.current === undefined && (phase.k === "live" || phase.k === "saving")) {
      const elapsedBeforeShown = phase.q.seconds * 1000 - phase.q.msRemaining;
      firstKey.current = elapsedBeforeShown + (performance.now() - shownAt.current);
    }
    edits.current++;
    const type = (e.nativeEvent as InputEvent).inputType ?? "";
    if (type.startsWith("delete")) deletes.current++;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (phase.k === "live") submit(phase.q, false);
    }
  };

  if (phase.k === "support") return <Support regions={phase.regions} />;

  const live = phase.k === "live" || phase.k === "saving";
  const q = live ? phase.q : null;
  const urgent = phase.k === "live" && secs !== null && secs * 1000 <= URGENT_MS;

  return (
    <div className="stage stage--fast" role="dialog" aria-modal="true" aria-label="Fast">
      {live && (
        <div className={`timer${urgent ? " is-urgent" : ""}`} role="timer" aria-label="Time remaining">
          <div className="timer-bar" ref={bar} />
        </div>
      )}
      <div className="stage-inner">
        <div className="stage-top">
          <span className="label">Fast{q ? ` · ${q.index} / ${q.perSitting}` : ""}</span>
          <Link className="text-btn" href="/">
            {live ? "Quit" : "Close"}
          </Link>
        </div>

        <div className="stage-body">
          {phase.k === "ready" && phase.next === 1 && (
            <>
              <h1>First reaction.</h1>
              <ul className="rules">
                <li>15 seconds a question</li>
                <li>Type whatever comes first</li>
                <li>It sends itself at zero</li>
              </ul>
            </>
          )}
          {phase.k === "ready" && phase.next > 1 && (
            <>
              <h1>Next.</h1>
              <p className="lede">
                {phase.next} of {phase.of}
              </p>
            </>
          )}
          {phase.k === "sitting_done" && (
            <>
              <h1>That’s {phase.of}.</h1>
              <p className="lede">The slow versions unlock in an hour, in a new sitting.</p>
              <div>
                <Link className="btn" href="/">
                  Done
                </Link>
              </div>
            </>
          )}
          {phase.k === "bank_done" && (
            <>
              <h1>That’s every question.</h1>
              <div>
                <Link className="btn" href="/">
                  Done
                </Link>
              </div>
            </>
          )}
          {phase.k === "error" && (
            <>
              <h1>Something went wrong.</h1>
              <p className="lede">{phase.message}</p>
            </>
          )}

          {(phase.k === "ready" || phase.k === "error") && (
            <div>
              <button className="btn" type="button" onClick={start} autoFocus>
                {phase.k === "error" ? "Try again" : "Start"} <span aria-hidden="true">→</span>
              </button>
            </div>
          )}

          {/* Always mounted and focusable (parked, not hidden), so focus and the phone keyboard survive. */}
          <div className={live || phase.k === "loading" ? undefined : "parked"}>
            {q && <p className="label q-label">{q.category}</p>}
            <h2 className={`prompt${q ? " enter" : ""}`} key={q?.answerId ?? "loading"} aria-live="polite">
              {q ? q.text : ""}
            </h2>
            <textarea
              ref={input}
              className="answer"
              rows={2}
              maxLength={1000}
              placeholder={q ? "Type your answer" : ""}
              aria-label="Your answer"
              autoComplete="off"
              autoCapitalize="sentences"
              spellCheck={false}
              readOnly={phase.k === "saving"}
              onInput={onInput}
              onKeyDown={onKeyDown}
            />
          </div>
        </div>

        {live && (
          <div className="stage-foot">
            <button
              className="text-btn hint"
              type="button"
              disabled={phase.k !== "live"}
              onPointerDown={(e) => e.preventDefault() /* keep the keyboard open */}
              onClick={() => phase.k === "live" && submit(phase.q, false)}
            >
              Send ↵
            </button>
            <span className={`secs${urgent ? " is-urgent" : ""}`} aria-hidden="true">
              {secs ?? q!.seconds}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
