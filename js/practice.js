/* enkrateia — practice engine
 *
 * Runs the Opening and Daily sessions. Each question gets twenty seconds;
 * the clock is deadline-based, so switching tabs doesn't buy time. There is
 * no back button. When time runs out, whatever is on screen is recorded
 * (a blank is recorded as a blank) along with how long the answer took.
 *
 * Everything is stored in localStorage under one key, in a shape a later
 * server or AI layer can read directly.
 */

(function () {
  "use strict";

  const SECONDS = 20;
  const URGENT_AT = 5;
  const STORE_KEY = "enkrateia.v1";
  const Q = window.ENK_QUESTIONS;
  const app = document.getElementById("app");

  const SECTIONS = {
    opening: {
      name: "Opening",
      title: "The opening",
      meta: "Once · about five minutes",
      desc: "A baseline. How you act on what you decide, what you avoid, what you value and where you slip. You take it once; it becomes the reference point for everything after.",
    },
    daily: {
      name: "Daily",
      title: "The daily",
      meta: "Every day · under three minutes",
      desc: "A short check-in. How you are, what matters today, what’s likely to get in the way, and whether you did what you said last time.",
    },
  };

  /* ---------- storage ---------- */

  const store = {
    load() {
      try {
        const d = JSON.parse(localStorage.getItem(STORE_KEY));
        if (d && typeof d === "object") return { opening: d.opening || null, daily: d.daily || {} };
      } catch (_) {}
      return { opening: null, daily: {} };
    },
    save(data) {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(data));
        return true;
      } catch (_) {
        return false;
      }
    },
  };

  /* ---------- dates ---------- */

  function dateKey(d) {
    d = d || new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  }

  function yesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dateKey(d);
  }

  function prettyDate(iso) {
    return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long" });
  }

  /* ---------- daily question set ---------- */

  // Small seeded shuffle so the rotating questions are stable for a given day.
  function seededRandom(seedText) {
    let h = 1779033703 ^ seedText.length;
    for (let i = 0; i < seedText.length; i++) {
      h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
  }

  function buildDaily(data) {
    const today = dateKey();
    const rand = seededRandom("enk-" + today);
    const pool = Q.dailyPool.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const set = Q.dailyStart.slice();

    const prevKey = Object.keys(data.daily).filter((k) => k < today).sort().pop();
    if (prevKey) {
      const focus = (data.daily[prevKey].answers || []).find((a) => a.id === "d-focus" && a.value);
      if (focus) set.push(Q.followThrough(prevKey === yesterdayKey() ? "Yesterday" : "Last time", focus.value));
    }

    return set.concat(pool.slice(0, Q.POOL_PICK), Q.dailyEnd);
  }

  /* ---------- tiny DOM helper ---------- */

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  function mount(...nodes) {
    cleanup();
    app.replaceChildren(...nodes);
    window.scrollTo(0, 0);
  }

  // Each view can register teardown (timers, key handlers).
  let teardown = [];
  function cleanup() {
    teardown.forEach((fn) => fn());
    teardown = [];
  }

  function onKey(handler) {
    document.addEventListener("keydown", handler);
    teardown.push(() => document.removeEventListener("keydown", handler));
  }

  /* ---------- views ---------- */

  function renderMenu() {
    const data = store.load();
    const today = dateKey();

    const openingDone = !!data.opening;
    const dailyDone = !!data.daily[today];

    function path(kind, done, statusText, primary) {
      const s = SECTIONS[kind];
      return el(
        "article",
        { class: "path" },
        el("span", { class: "label" }, kind === "opening" ? "I" : "II"),
        el("h2", {}, s.title),
        el("p", { class: "meta" }, s.meta),
        el("p", {}, s.desc),
        el("p", { class: "status" }, el("span", { class: "dot" + (done ? " is-done" : "") }), statusText),
        el("div", { class: "actions" }, primary)
      );
    }

    const openingAction = openingDone
      ? [
          el("button", { class: "btn btn--ghost", onclick: () => renderSummary("opening", data.opening, false) }, "Review"),
          el("button", { class: "link-btn", onclick: () => renderIntro("opening") }, "Retake"),
        ]
      : el("button", { class: "btn", onclick: () => renderIntro("opening") }, "Begin");

    const dailyAction = dailyDone
      ? el("button", { class: "btn btn--ghost", onclick: () => renderSummary("daily", data.daily[today], false) }, "Review today")
      : el("button", { class: "btn" + (openingDone ? "" : " btn--ghost"), onclick: () => renderIntro("daily") }, "Begin today");

    const days = Object.keys(data.daily).length;

    mount(
      el(
        "section",
        { class: "practice" },
        el("span", { class: "label" }, "The practice"),
        el("h1", {}, "Answer first. Think later."),
        el(
          "p",
          { class: "lede" },
          "Short, simple questions. Twenty seconds each. You don’t need to explain yourself or have it all worked out. Answer with what’s true, and the reading comes afterwards."
        ),
        el(
          "div",
          { class: "paths" },
          path("opening", openingDone, openingDone ? `Completed ${prettyDate(data.opening.completedAt)}` : "Not yet taken", openingAction),
          path(
            "daily",
            dailyDone,
            dailyDone ? "Done for today" : days ? `Not yet today · ${days} ${days === 1 ? "day" : "days"} so far` : "Not yet today",
            dailyAction
          )
        )
      )
    );
  }

  function renderIntro(kind) {
    const s = SECTIONS[kind];
    const data = store.load();
    const count = kind === "opening" ? Q.opening.length : buildDaily(data).length;

    const rules = [
      `${count} questions, twenty seconds each.`,
      "No going back. Your first answer is the one we want.",
      "Short is fine. A tap or a few words is enough.",
      "If the clock runs out, that’s an answer too.",
      "Afterwards you’ll see what each question was really looking at.",
    ];

    mount(
      el(
        "section",
        { class: "practice" },
        el("span", { class: "label" }, s.name),
        el("h1", {}, s.title.charAt(0).toUpperCase() + s.title.slice(1)),
        el("p", { class: "lede" }, s.desc),
        el(
          "ol",
          { class: "rules" },
          rules.map((r, i) => el("li", {}, el("span", { class: "n" }, String(i + 1)), el("span", {}, r)))
        ),
        el(
          "div",
          { class: "actions" },
          el("button", { class: "btn", onclick: () => runSession(kind) }, "Start"),
          el("button", { class: "link-btn", onclick: renderMenu }, "Back")
        )
      )
    );
  }

  function runSession(kind) {
    const s = SECTIONS[kind];
    const questions = kind === "opening" ? Q.opening.slice() : buildDaily(store.load());
    const answers = [];
    let index = 0;

    const count = el("span", { class: "count label" });
    const timer = el("div", { class: "timer", role: "timer", "aria-label": "Time remaining" });
    const bar = el("div", { class: "timer-bar" });
    timer.append(bar);
    const secs = el("span", { class: "secs" }, String(SECONDS));
    const qLabel = el("span", { class: "label" });
    const stage = el("div", { "aria-live": "polite" });

    mount(
      el(
        "section",
        { class: "session" },
        el(
          "div",
          { class: "session-top" },
          el("span", { class: "label" }, s.name),
          count,
          el("button", { class: "link-btn", onclick: quit }, "Quit")
        ),
        timer,
        el("div", { class: "timer-row" }, qLabel, secs),
        stage
      )
    );

    // Session-level teardown for the active question's clock.
    let stopQuestion = () => {};
    teardown.push(() => stopQuestion());

    function quit() {
      stopQuestion();
      renderMenu();
    }

    function show() {
      if (index >= questions.length) return finish();
      const q = questions[index];
      count.textContent = `${index + 1} / ${questions.length}`;
      qLabel.textContent = q.label;
      timer.classList.remove("is-urgent");

      let done = false;
      let raf = 0;
      let pendingAdvance = 0;
      let getValue = () => null;
      const started = performance.now();
      const deadline = started + SECONDS * 1000;

      const question = el("div", { class: "question enter" }, el("h2", { class: "prompt" }, q.prompt));
      const response = buildResponse(q, (v) => commit(v, false));
      getValue = response.getValue;
      question.append(response.node);
      stage.replaceChildren(question);
      response.focus && response.focus();

      const keyHandler = (e) => response.onKey && response.onKey(e);
      document.addEventListener("keydown", keyHandler);

      stopQuestion = () => {
        cancelAnimationFrame(raf);
        clearTimeout(pendingAdvance);
        document.removeEventListener("keydown", keyHandler);
      };

      function commit(value, timedOut) {
        if (done) return;
        done = true;
        cancelAnimationFrame(raf);
        document.removeEventListener("keydown", keyHandler);
        question.classList.add("is-locked");

        const ms = Math.round(Math.min(performance.now() - started, SECONDS * 1000));
        const clean = typeof value === "string" ? value.trim() : value;
        answers.push({
          id: q.id,
          label: q.label,
          type: q.type,
          prompt: q.prompt,
          value: clean === "" || clean == null ? null : clean,
          ends: q.ends || null,
          ms,
          timedOut,
          lens: q.lens || null,
        });

        // Brief pause so a tapped choice registers visually before moving on.
        pendingAdvance = setTimeout(() => {
          index++;
          show();
        }, timedOut ? 350 : 220);
      }

      function tick() {
        const left = deadline - performance.now();
        bar.style.transform = `scaleX(${Math.max(0, left / (SECONDS * 1000))})`;
        secs.textContent = String(Math.max(0, Math.ceil(left / 1000)));
        if (left <= URGENT_AT * 1000) timer.classList.add("is-urgent");
        if (left <= 0) return commit(getValue(), true);
        raf = requestAnimationFrame(tick);
      }
      tick();
    }

    function finish() {
      stopQuestion();
      const data = store.load();
      const record = { completedAt: new Date().toISOString(), answers };
      if (kind === "opening") data.opening = record;
      else data.daily[dateKey()] = record;
      const saved = store.save(data);
      renderSummary(kind, record, true, saved);
    }

    show();
  }

  function buildResponse(q, submit) {
    if (q.type === "text") {
      const input = el("textarea", {
        class: "answer-text",
        rows: "2",
        maxlength: "160",
        placeholder: q.placeholder || "",
        "aria-label": q.prompt,
        autocomplete: "off",
        autocapitalize: "sentences",
        spellcheck: "false",
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          submit(input.value);
        }
      });
      const node = el(
        "div",
        {},
        input,
        el(
          "div",
          { class: "text-foot" },
          el("span", { class: "label" }, "Enter to continue"),
          el("button", { class: "btn", onclick: () => submit(input.value) }, "Next")
        )
      );
      return { node, getValue: () => input.value, focus: () => input.focus({ preventScroll: true }) };
    }

    let picked = null;
    const buttons = [];

    function pick(value, btn) {
      if (picked !== null) return;
      picked = value;
      btn.classList.add("is-picked");
      submit(value);
    }

    if (q.type === "scale") {
      const row = el("div", { class: "scale", role: "group", "aria-label": `${q.ends[0]} to ${q.ends[1]}` });
      for (let n = 1; n <= 5; n++) {
        const b = el("button", { type: "button", "aria-label": String(n) }, String(n));
        b.addEventListener("click", () => pick(n, b));
        buttons.push(b);
        row.append(b);
      }
      const node = el(
        "div",
        {},
        row,
        el("div", { class: "scale-ends" }, el("span", {}, q.ends[0]), el("span", {}, q.ends[1]))
      );
      return {
        node,
        getValue: () => picked,
        onKey: (e) => {
          const n = parseInt(e.key, 10);
          if (n >= 1 && n <= 5) pick(n, buttons[n - 1]);
        },
      };
    }

    // choice
    const list = el("div", { class: "choices", role: "group" });
    q.options.forEach((opt, i) => {
      const b = el("button", { type: "button" }, el("span", { class: "k" }, String(i + 1)), el("span", {}, opt));
      b.addEventListener("click", () => pick(opt, b));
      buttons.push(b);
      list.append(b);
    });
    return {
      node: list,
      getValue: () => picked,
      onKey: (e) => {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= q.options.length) pick(q.options[n - 1], buttons[n - 1]);
      },
    };
  }

  function formatAnswer(a) {
    if (a.value == null) return null;
    if (a.type === "scale") {
      const ends = a.ends ? ` (${a.ends[0]} → ${a.ends[1]})` : "";
      return `${a.value} of 5${ends}`;
    }
    return String(a.value);
  }

  function renderSummary(kind, record, fresh, saved) {
    const s = SECTIONS[kind];
    const find = (id) => (record.answers.find((a) => a.id === id) || {}).value;

    const blanks = record.answers.filter((a) => a.value == null).length;
    const avg = record.answers.reduce((t, a) => t + a.ms, 0) / Math.max(1, record.answers.length) / 1000;

    let heading, intro;
    if (fresh && kind === "opening") {
      heading = "Your baseline is set.";
      intro = "Below is what you said, and what each question was looking at. Read the lenses as ideas to test against your own life, not verdicts. Come back tomorrow for your first daily.";
    } else if (fresh) {
      heading = "Done for today.";
      intro = "Here’s what you said, and the thinking behind each question.";
    } else {
      heading = kind === "opening" ? "Your opening" : "Today";
      intro = `Completed ${prettyDate(record.completedAt)}.`;
    }

    let commitment = null;
    if (kind === "daily") {
      const focus = find("d-focus");
      const obstacle = find("d-obstacle");
      const plan = find("d-plan");
      if (focus) {
        const parts = [`Today: ${focus}.`];
        if (obstacle && obstacle !== "Nothing much" && plan) {
          parts.push(`If ${obstacle.charAt(0).toLowerCase() + obstacle.slice(1)} gets in the way, I will ${plan.replace(/[.\s]+$/, "")}.`);
        }
        commitment = el("div", { class: "commitment" }, el("span", { class: "label" }, "Your day in one line"), parts.join(" "));
      }
    }

    mount(
      el(
        "section",
        { class: "summary" },
        el("span", { class: "label" }, s.name),
        el("h1", {}, heading),
        el("p", { class: "lede" }, intro),
        el(
          "p",
          { class: "label" },
          `${record.answers.length} answers · average ${avg.toFixed(1)}s` + (blanks ? ` · ${blanks} left blank` : "")
        ),
        saved === false
          ? el("p", {}, "Note: your browser blocked storage, so these answers won’t be kept after you leave this page.")
          : null,
        commitment,
        el(
          "ol",
          { class: "record" },
          record.answers.map((a) => {
            const text = formatAnswer(a);
            return el(
              "li",
              {},
              el(
                "div",
                { class: "head" },
                el("span", { class: "label" }, a.label),
                el("span", { class: "label t" }, a.timedOut ? "time ran out" : `${(a.ms / 1000).toFixed(1)}s`)
              ),
              el("p", { class: "q" }, a.prompt),
              el("p", { class: "a" + (text ? "" : " is-blank") }, text || "No answer. That’s worth noticing too."),
              a.lens
                ? el(
                    "div",
                    { class: "lens" },
                    el("span", { class: "lens-src" }, a.lens.source),
                    el("p", {}, a.lens.note)
                  )
                : null
            );
          })
        ),
        el("div", { class: "actions" }, el("button", { class: "btn", onclick: renderMenu }, "Back to the practice"))
      )
    );
  }

  /* ---------- entry ---------- */

  const requested = new URLSearchParams(location.search).get("s");
  if (requested === "opening" || requested === "daily") {
    history.replaceState(null, "", location.pathname);
    const data = store.load();
    if (requested === "daily" && data.daily[dateKey()]) renderSummary("daily", data.daily[dateKey()], false);
    else renderIntro(requested);
  } else {
    renderMenu();
  }
})();
