/** Two offset squares: the DL8 mark. Drawn in the surrounding text color. */
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2.8" aria-hidden="true">
      <rect x="1.5" y="1.5" width="15" height="15" />
      <rect x="9.5" y="9.5" width="15" height="15" />
    </svg>
  );
}

export function Arrow({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true" className="shrink-0">
      <path d="M2.5 10h14M10.5 4l6 6-6 6" />
    </svg>
  );
}
