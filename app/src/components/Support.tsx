import Link from "next/link";
import { ELSEWHERE, type RegionSupport } from "@/lib/support";

/**
 * Shown when the crisis check triggers. Plain, warm, no diagnosis, no
 * "we detected". The person can always leave.
 */
export function Support({ regions, onLeave }: { regions: RegionSupport[]; onLeave?: () => void }) {
  const [first, ...rest] = regions;
  return (
    <div className="stage stage--support" role="dialog" aria-modal="true" aria-labelledby="support-title">
      <div className="stage-inner support">
        <div className="stage-body">
          <h1 id="support-title">Let’s pause here.</h1>
          <p className="lede">
            What you wrote sounded heavy. If things are hard right now, talking to someone helps. These are free and
            confidential, and you don’t need to explain anything to call.
          </p>

          {first && (
            <>
              <p className="emergency">
                If you’re in danger right now, call <b>{first.emergency}</b>.
              </p>
              <RegionBlock r={first} />
            </>
          )}

          <ul className="support-list">
            <li>
              <span>
                <b>{ELSEWHERE.name}</b> · {ELSEWHERE.contact}
              </span>
              <a href={ELSEWHERE.href}>findahelpline.com</a>
            </li>
          </ul>

          {rest.length > 0 && (
            <details>
              <summary className="text-btn">Other countries</summary>
              {rest.map((r) => (
                <RegionBlock key={r.region} r={r} />
              ))}
            </details>
          )}

          <p style={{ marginTop: "2rem" }}>
            {onLeave ? (
              <button className="text-btn" type="button" onClick={onLeave}>
                Back to the start
              </button>
            ) : (
              <Link className="text-btn" href="/">
                Back to the start
              </Link>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

function RegionBlock({ r }: { r: RegionSupport }) {
  return (
    <>
      <p className="region label">{r.label}</p>
      <ul className="support-list">
        {r.resources.map((res) => (
          <li key={res.name}>
            <span>
              <b>{res.name}</b>
            </span>
            {res.href ? <a href={res.href}>{res.contact}</a> : <span>{res.contact}</span>}
          </li>
        ))}
        <li>
          <span>Emergency</span>
          <span>{r.emergency}</span>
        </li>
      </ul>
    </>
  );
}
