/* enkrateia — practice engine
 *
 * Opening and Daily sessions. Every answer is typed. Each question gets
 * twenty seconds on a deadline clock, so switching tabs doesn't buy time.
 * No going back. When time runs out, whatever has been typed is kept and
 * marked as timed out.
 *
 * One text field is reused for every question so a phone keyboard stays
 * open for the whole session.
 *
 * Data lives in localStorage under one key, shaped so a later server or
 * AI layer can read it directly.
 */

(function () {
  "use strict";

  const SECONDS = 20;
  const URGENT_AT = 5;
  const STORE_KEY = "enkrateia.v1";
  const Q = window.ENK_QUESTIONS;
  const app = document.getElementById("app");

  const SECTIONS = {
    opening: { name: "Opening", tone: "blue", line: "Who you are right now.", when: "Once" },
    daily: { name: "Daily", tone: "green", line: "What matters today.", when: "Every day" },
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
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function yesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dateKey(d);
  }
  function prettyDate(iso) {
    return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }

  /* ---------- question sets ---------- */

  function seededRandom(seed) {
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i++) {
      h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return () => {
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

  function questionsFor(kind) {
    return kind === "opening" ? Q.opening.slice() : buildDaily(store.load());
  }

  /* ---------- DOM helpers ---------- */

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

  let teardown = [];
  function cleanup() {
    teardown.forEach((fn) => fn());
    teardown = [];
  }

  function mount(...nodes) {
    cleanup();
    closeStage();
    app.replaceChildren(...nodes);
    window.scrollTo(0, 0);
  }

  // Full-screen colour layer used for the intro and the questions.
  let stage = null;
  function openStage(kind) {
    cleanup();
    closeStage();
    stage = el("div", { class: `stage stage--${kind}`, role: "dialog", "aria-modal": "true", "aria-label": SECTIONS[kind].name });
    document.body.append(stage);
    document.body.classList.add("in-session");
    return stage;
  }
  function closeStage() {
    if (stage) stage.remove();
    stage = null;
    document.body.classList.remove("in-session");
  }

  /* ---------- menu ---------- */

  function renderMenu() {
    const data = store.load();
    const today = data.daily[dateKey()];

    function path(kind, done, status, action) {
      const s = SECTIONS[kind];
      return el(
        "button",
        { class: `path path--${s.tone}`, type: "button", onclick: action },
        el("span", { class: "label" }, s.when),
        el("h2", {}, s.name),
        el("p", {}, s.line),
        el(
          "span",
          { class: "foot" },
          el("span", { class: "status" + (done ? " is-done" : "") }, el("i"), status),
          el("span", { class: "cta" }, done ? "Review" : "Start →")
        )
      );
    }

    mount(
      el(
        "section",
        { class: "wrap practice" },
        el("h1", {}, "Practice"),
        el(
          "div",
          { class: "paths" },
          path(
            "opening",
            !!data.opening,
            data.opening ? `Done ${prettyDate(data.opening.completedAt)}` : "Not taken",
            () => (data.opening ? renderSummary("opening", data.opening) : renderIntro("opening"))
          ),
          path(
            "daily",
            !!today,
            today ? "Done today" : "Not done today",
            () => (today ? renderSummary("daily", today) : renderIntro("daily"))
          )
        )
      )
    );
  }

  /* ---------- intro ---------- */

  function renderIntro(kind) {
    const s = SECTIONS[kind];
    const questions = questionsFor(kind);
    const layer = openStage(kind);

    layer.append(
      el(
        "div",
        { class: "stage-inner" },
        el(
          "div",
          { class: "stage-top" },
          el("span", { class: "label" }, s.when),
          el("button", { class: "text-btn", type: "button", onclick: renderMenu }, "Back")
        ),
        el(
          "div",
          { class: "stage-body" },
          el("h1", {}, s.name),
          el(
            "ul",
            { class: "rules" },
            el("li", {}, `${questions.length} questions`),
            el("li", {}, "20 seconds each"),
            el("li", {}, "Type the first true thing"),
            el("li", {}, "No going back")
          ),
          el(
            "div",
            {},
            el(
              "button",
              { class: "btn", type: "button", onclick: () => runSession(kind, questions) },
              "Start ",
              el("span", { class: "arrow", "aria-hidden": "true" }, "→")
            )
          )
        )
      )
    );
    layer.querySelector(".btn").focus();
  }

  /* ---------- session ---------- */

  function runSession(kind, questions) {
    const s = SECTIONS[kind];
    const layer = openStage(kind);
    const answers = [];
    let index = 0;

    const bar = el("div", { class: "timer-bar" });
    const timer = el("div", { class: "timer", role: "timer", "aria-label": "Time remaining" }, bar);
    const count = el("span", { class: "label" });
    const qLabel = el("p", { class: "label q-label" });
    const prompt = el("h2", { class: "prompt", "aria-live": "polite" });
    const secs = el("span", { class: "secs", "aria-hidden": "true" }, String(SECONDS));
    const input = el("textarea", {
      class: "answer",
      rows: "2",
      maxlength: "200",
      autocomplete: "off",
      autocapitalize: "sentences",
      spellcheck: "false",
      "aria-label": "Your answer",
    });

    layer.append(
      timer,
      el(
        "div",
        { class: "stage-inner" },
        el(
          "div",
          { class: "stage-top" },
          el("span", {}, el("span", { class: "label" }, s.name + " · "), count),
          el("button", { class: "text-btn", type: "button", onclick: renderMenu }, "Quit")
        ),
        el("div", { class: "stage-body" }, qLabel, prompt, input),
        el("div", { class: "stage-foot" }, el("span", { class: "hint" }, "Enter to continue"), secs)
      )
    );

    // Current question's state.
    let started = 0;
    let deadline = 0;
    let raf = 0;
    let advance = 0;
    let accepting = false;

    function onKey(e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (accepting) commit(false);
      }
    }
    input.addEventListener("keydown", onKey);
    teardown.push(() => {
      cancelAnimationFrame(raf);
      clearTimeout(advance);
    });

    function show() {
      if (index >= questions.length) return finish();
      const q = questions[index];

      count.textContent = `${index + 1} / ${questions.length}`;
      qLabel.textContent = q.label;
      prompt.textContent = q.prompt;
      prompt.classList.remove("enter");
      void prompt.offsetWidth; // restart the entrance animation
      prompt.classList.add("enter");
      input.value = "";
      input.placeholder = q.hint || "Type your answer";
      input.focus({ preventScroll: true });

      timer.classList.remove("is-urgent");
      secs.classList.remove("is-urgent");
      started = performance.now();
      deadline = started + SECONDS * 1000;
      accepting = true;
      tick();
    }

    function tick() {
      const left = deadline - performance.now();
      bar.style.transform = `scaleX(${Math.max(0, left / (SECONDS * 1000))})`;
      secs.textContent = String(Math.max(0, Math.ceil(left / 1000)));
      if (left <= URGENT_AT * 1000) {
        timer.classList.add("is-urgent");
        secs.classList.add("is-urgent");
      }
      if (left <= 0) return commit(true);
      raf = requestAnimationFrame(tick);
    }

    function commit(timedOut) {
      if (!accepting) return;
      accepting = false;
      cancelAnimationFrame(raf);

      const q = questions[index];
      const value = input.value.trim();
      answers.push({
        id: q.id,
        label: q.label,
        prompt: q.prompt,
        value: value || null,
        ms: Math.round(Math.min(performance.now() - started, SECONDS * 1000)),
        timedOut,
        lens: q.lens || null,
      });

      advance = setTimeout(() => {
        index++;
        show();
      }, timedOut ? 300 : 150);
    }

    function finish() {
      const data = store.load();
      const record = { completedAt: new Date().toISOString(), answers };
      if (kind === "opening") data.opening = record;
      else data.daily[dateKey()] = record;
      renderSummary(kind, record, { fresh: true, saved: store.save(data) });
    }

    show();
  }

  /* ---------- summary ---------- */

  function renderSummary(kind, record, opts) {
    opts = opts || {};
    const s = SECTIONS[kind];
    const get = (id) => (record.answers.find((a) => a.id === id) || {}).value;
    const blanks = record.answers.filter((a) => !a.value).length;

    const title = opts.fresh ? (kind === "opening" ? "Baseline set." : "Done for today.") : s.name;
    const meta = [prettyDate(record.completedAt), `${record.answers.length} answers`];
    if (blanks) meta.push(`${blanks} blank`);

    let dayLine = null;
    if (kind === "daily" && get("d-focus")) {
      const cell = (label, text) => (text ? el("div", {}, el("span", { class: "label" }, label), el("p", {}, text)) : null);
      dayLine = el(
        "div",
        { class: "day-line" },
        cell("Today", get("d-focus")),
        cell("If", get("d-obstacle")),
        cell("Then", get("d-plan"))
      );
    }

    mount(
      el(
        "section",
        { class: `summary-head summary-head--${kind}` },
        el(
          "div",
          { class: "wrap" },
          el("span", { class: "label" }, s.name),
          el("h1", {}, title),
          el("p", { class: "meta" }, meta.join(" · ")),
          opts.saved === false ? el("p", { class: "meta" }, "Storage is blocked in this browser, so this won’t be kept.") : null,
          dayLine
        )
      ),
      el(
        "div",
        { class: "wrap" },
        el(
          "ol",
          { class: `record record--${kind}` },
          record.answers.map((a) =>
            el(
              "li",
              {},
              el(
                "div",
                { class: "q" },
                el("span", {}, a.prompt),
                el("span", { class: "t" }, a.timedOut ? "time up" : `${(a.ms / 1000).toFixed(1)}s`)
              ),
              el("p", { class: "a" + (a.value ? "" : " is-blank") }, a.value || "No answer"),
              a.lens ? el("div", { class: "lens" }, el("b", {}, a.lens.source), el("p", {}, a.lens.note)) : null
            )
          )
        ),
        el(
          "div",
          { class: "summary-actions" },
          el("button", { class: "btn", type: "button", onclick: renderMenu }, "Done"),
          kind === "opening" ? el("button", { class: "text-btn", type: "button", onclick: () => renderIntro("opening") }, "Retake") : null
        )
      )
    );
  }

  /* ---------- entry ---------- */

  // Deep links: questions.html#opening or #daily (?s= kept for old links).
  const requested = location.hash.slice(1) || new URLSearchParams(location.search).get("s");
  try {
    history.replaceState(null, "", location.pathname);
  } catch (_) {}
  renderMenu();
  if (requested === "opening" || requested === "daily") {
    const data = store.load();
    const done = requested === "opening" ? data.opening : data.daily[dateKey()];
    if (done) renderSummary(requested, done);
    else renderIntro(requested);
  }
})();
