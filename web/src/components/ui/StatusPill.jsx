const TONES = {
  info: 'bg-info-bg text-info-fg',
  success: 'bg-success-bg text-success-fg',
  warning: 'bg-warning-bg text-warning-fg',
  danger: 'bg-danger-bg text-danger-fg',
  neutral: 'bg-neutral-bg text-neutral-fg',
};

const DOT_TONES = {
  info: 'bg-info-fg',
  success: 'bg-success-fg',
  warning: 'bg-warning-fg',
  danger: 'bg-danger-fg',
  neutral: 'bg-neutral-fg',
};

// Old tone names still accepted by existing callers.
const LEGACY = { brand: 'info', teal: 'success', amber: 'warning', rose: 'danger' };

export function statusTone(status) {
  const s = (status || '').toLowerCase();
  if (['deploying', 'running', 'queued'].includes(s)) return { tone: 'info', pulse: true };
  if (['online', 'success', 'healthy'].includes(s)) return { tone: 'success', pulse: false };
  if (['stopped', 'cancelled'].includes(s)) return { tone: 'warning', pulse: false };
  if (['failed', 'errored', 'unhealthy', 'offline'].includes(s)) return { tone: 'danger', pulse: false };
  return { tone: 'neutral', pulse: false };
}

export function StatusPill({ tone = 'neutral', pulse = false, children, className = '' }) {
  const t = LEGACY[tone] ?? (TONES[tone] ? tone : 'neutral');
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        TONES[t],
        className,
      ].join(' ')}
    >
      <span className={['h-1.5 w-1.5 rounded-full', DOT_TONES[t], pulse ? 'animate-pulse' : ''].join(' ')} />
      {children}
    </span>
  );
}
