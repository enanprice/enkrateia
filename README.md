# enkrateia

A self-mastery practice built on simple, timed questions. The questions are plain and quick to answer; the depth comes afterwards, when each answer is shown next to the philosophical or psychological idea behind it.

## Run it

No build step. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Structure

| File | What it is |
| --- | --- |
| `index.html` | Home page: purpose, the two parts of the practice, why twenty seconds, foundations |
| `questions.html` | The practice: Opening and Daily sessions |
| `js/questions.js` | Question bank. Each question has a `lens` (the idea behind it), shown only after answering |
| `js/practice.js` | Session engine: 20-second deadline timer, no going back, local storage, summary |
| `css/style.css` | All styles |

## How a session works

- Every question gets 20 seconds. The clock is deadline-based, so switching tabs doesn't buy time.
- Question types: `scale` (1–5), `choice` (tap one), `text` (one short line). Most are taps.
- No back button. On timeout, whatever is on screen is saved, along with `timedOut: true`.
- Response time (`ms`) is stored for every answer.
- **Opening**: 16 questions, taken once (can be retaken).
- **Daily**: a fixed start and end, three questions rotated from a pool (stable for a given date), plus a follow-up on the previous day's stated priority.

## Data

Everything is saved in `localStorage` under `enkrateia.v1`:

```js
{
  opening: { completedAt, answers: [...] },
  daily: { "2026-12-04": { completedAt, answers: [...] } }
}
// answer: { id, label, type, prompt, value, ends, ms, timedOut, lens }
```

Nothing leaves the device yet.
