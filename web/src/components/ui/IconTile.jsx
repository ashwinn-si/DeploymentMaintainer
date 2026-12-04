const TONES = {
  orange: 'bg-tile-orange-bg text-tile-orange-fg',
  indigo: 'bg-tile-indigo-bg text-tile-indigo-fg',
  teal: 'bg-tile-teal-bg text-tile-teal-fg',
  fuchsia: 'bg-tile-fuchsia-bg text-tile-fuchsia-fg',
  blue: 'bg-tile-blue-bg text-tile-blue-fg',
};

// Tinted rounded tile holding an icon component or a letter/children (app avatars).
export function IconTile({ tone = 'orange', icon: Icon, size = 32, className = '', children }) {
  return (
    <span
      className={[
        'inline-flex shrink-0 items-center justify-center rounded-lg text-[13px] font-semibold uppercase leading-none',
        TONES[tone] ?? TONES.orange,
        className,
      ].join(' ')}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {Icon ? <Icon style={{ width: Math.round(size * 0.5), height: Math.round(size * 0.5) }} /> : children}
    </span>
  );
}
