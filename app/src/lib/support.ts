/**
 * Support resources shown when the crisis check triggers.
 * Region is a best guess (hosting geo header or browser language), so the
 * matched region is shown first and the rest stay visible.
 *
 * Review these numbers before launch and on a schedule after it.
 */

export type Resource = { name: string; contact: string; href?: string };
export type RegionSupport = { region: string; label: string; emergency: string; resources: Resource[] };

export const SUPPORT: RegionSupport[] = [
  {
    region: "US", label: "United States", emergency: "911",
    resources: [{ name: "988 Suicide & Crisis Lifeline", contact: "Call or text 988", href: "tel:988" }],
  },
  {
    region: "GB", label: "United Kingdom", emergency: "999",
    resources: [
      { name: "Samaritans", contact: "Call 116 123", href: "tel:116123" },
      { name: "Shout", contact: "Text SHOUT to 85258", href: "sms:85258" },
    ],
  },
  {
    region: "IE", label: "Ireland", emergency: "112 or 999",
    resources: [{ name: "Samaritans", contact: "Call 116 123", href: "tel:116123" }],
  },
  {
    region: "CA", label: "Canada", emergency: "911",
    resources: [{ name: "9-8-8 Suicide Crisis Helpline", contact: "Call or text 988", href: "tel:988" }],
  },
  {
    region: "AU", label: "Australia", emergency: "000",
    resources: [{ name: "Lifeline", contact: "Call 13 11 14", href: "tel:131114" }],
  },
  {
    region: "NZ", label: "New Zealand", emergency: "111",
    resources: [{ name: "Need to talk?", contact: "Call or text 1737", href: "tel:1737" }],
  },
];

export const ELSEWHERE: Resource = {
  name: "Find A Helpline",
  contact: "Free services in most countries",
  href: "https://findahelpline.com",
};

/** Matched region first, then the rest. */
export function supportFor(region: string | null | undefined): RegionSupport[] {
  const r = (region ?? "").toUpperCase();
  const match = SUPPORT.find((s) => s.region === r);
  return match ? [match, ...SUPPORT.filter((s) => s !== match)] : SUPPORT;
}
