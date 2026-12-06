/** Two equal circles, the reactive self and the considered self; the overlap is filled. */
export function Mark({ size = 36 }: { size?: number }) {
  return (
    <svg className="mark" width={size} height={(size * 22) / 36} viewBox="0 0 64 40" aria-hidden="true">
      <defs>
        <clipPath id="mark-right">
          <circle cx="38" cy="20" r="15" />
        </clipPath>
      </defs>
      <circle cx="26" cy="20" r="15" fill="#2c5b48" clipPath="url(#mark-right)" />
      <circle cx="26" cy="20" r="15" fill="none" stroke="#15233b" strokeWidth="2.5" />
      <circle cx="38" cy="20" r="15" fill="none" stroke="#15233b" strokeWidth="2.5" />
    </svg>
  );
}
