import { Logo } from './Logo.jsx';

const MARKS = { sm: 'h-8 w-8', md: 'h-12 w-12', lg: 'h-16 w-16' };
const LINES = { sm: 'w-16', md: 'w-24', lg: 'w-32' };

// Branded loader: the logo mark with its server bars pulsing in sequence and a thin accent line sweeping beneath.
export function Loader({ label = 'Loading…', size = 'md', fullscreen = false, className = '' }) {
  const box = fullscreen ? 'min-h-dvh' : size === 'sm' ? 'py-8' : 'min-h-[40vh]';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 ${box} ${className}`}
    >
      <Logo decorative animated className={MARKS[size] ?? MARKS.md} />
      <span aria-hidden="true" className={`dm-sweep ${LINES[size] ?? LINES.md}`} />
      <span className="text-[13px] text-[var(--text-muted)]">{label}</span>
    </div>
  );
}
