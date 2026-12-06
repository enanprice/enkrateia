# enkrateia

> **The app is being rebuilt in [`app/`](app/)** (Next.js + Postgres, fast/slow answers with LLM comparison). The static prototype below stays until the new app replaces it.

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
- Every answer is typed. Questions are short and open, so a few words is enough.
- No back button. On timeout, whatever has been typed is saved, along with `timedOut: true`.
- Response time (`ms`) is stored for every answer.
- **Opening**: 14 questions, taken once (can be retaken).
- **Daily**: a fixed start and end, three questions rotated from a pool (stable for a given date), plus a follow-up on the previous day's stated priority.

## Colour

Blue for the Opening (approach, reflection), green for the Daily (growth, mastery), amber only for actions and the last five seconds. No red. Colours are deep and muted because saturation drives arousal and brightness drives pleasantness. Reasoning and sources are at the top of `css/style.css`.

## Data

Everything is saved in `localStorage` under `enkrateia.v1`:

```js
{
  opening: { completedAt, answers: [...] },
  daily: { "2026-12-04": { completedAt, answers: [...] } }
}
// answer: { id, label, prompt, value, ms, timedOut, lens }
```

Nothing leaves the device yet.
