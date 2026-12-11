// Flat brand mark: an accent tile with an up-arrow (deploy) over two server bars.
// The bars carry `dm-bar` so the Loader can pulse them in sequence.
export function Logo({ className = 'h-6 w-6', decorative = false, withWordmark = false, animated = false }) {
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'Deploy Maintainer' };
  const mark = (
    <svg
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      focusable="false"
      {...a11y}
    >
      <rect width="32" height="32" rx="7" style={{ fill: 'var(--accent)' }} />
      <path
        d="M10 12 L16 6 L22 12"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ stroke: 'var(--accent-contrast)' }}
      />
      <rect className={animated ? 'dm-bar dm-bar-1' : undefined} x="7" y="15.5" width="18" height="4.5" rx="1.5" style={{ fill: 'var(--accent-contrast)' }} />
      <rect className={animated ? 'dm-bar dm-bar-2' : undefined} x="7" y="22" width="18" height="4.5" rx="1.5" style={{ fill: 'var(--accent-contrast)' }} />
    </svg>
  );
  if (!withWordmark) return mark;
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
      {mark}
      <span>Deploy Maintainer</span>
    </span>
  );
}
