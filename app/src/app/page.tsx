import Link from "next/link";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <p className="greek">
              ἐγκράτεια &nbsp;<em>power within</em>
            </p>
            <h1>Answer twice. See what changes.</h1>
            <Link className="btn" href="/fast">
              Begin <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="hero-art" aria-hidden="true">
            <svg viewBox="0 0 200 120">
              {/* Two equal outlines; only the overlap, what both answers share, is filled. */}
              <defs>
                <clipPath id="hero-right">
                  <circle cx="128" cy="60" r="51" />
                </clipPath>
              </defs>
              <circle cx="72" cy="60" r="51" fill="#e9a944" clipPath="url(#hero-right)" />
              <circle cx="72" cy="60" r="51" fill="none" stroke="#f5f2ec" strokeWidth="2" />
              <circle cx="128" cy="60" r="51" fill="none" stroke="#f5f2ec" strokeWidth="2" />
            </svg>
            <div className="captions label">
              <span>Reactive</span>
              <span>Considered</span>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="tiles" aria-label="How it works">
          <div className="tile tile--blue">
            <span className="label">15 seconds</span>
            <h2>Fast</h2>
            <p>Your first reaction.</p>
          </div>
          <div className="tile tile--green">
            <span className="label">An hour later</span>
            <h2>Slow</h2>
            <p>The same question, with all the time you want.</p>
          </div>
          <div className="tile tile--amber">
            <span className="label">Then</span>
            <h2>Compare</h2>
            <p>What shifted, what went missing, what doesn’t add up.</p>
          </div>
        </section>
      </div>
    </>
  );
}
