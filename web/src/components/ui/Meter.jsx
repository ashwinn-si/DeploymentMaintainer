import { motion, useReducedMotion } from 'framer-motion';

// Default color by label; `color` prop (any CSS color, e.g. 'var(--chart-4)') overrides. Red above 90%.
function pickColor(label, value, color) {
  if (value > 90) return 'var(--danger-solid)';
  if (color) return color;
  const l = String(label || '').toLowerCase();
  if (l.includes('ram') || l.includes('mem')) return 'var(--metric-mem)';
  if (l.includes('disk')) return 'var(--metric-disk)';
  return 'var(--metric-cpu)';
}

export function Meter({ label, value, unit = '%', color, className = '' }) {
  const clamped = Math.min(100, Math.max(0, value ?? 0));
  const fill = pickColor(label, clamped, color);
  const reduce = useReducedMotion();
  return (
    <div className={['space-y-1.5', className].join(' ')}>
      <div className="flex items-center justify-between text-xs">
        {label ? <span className="text-muted-fg">{label}</span> : <span />}
        <span className="font-medium text-fg">
          {Math.round(clamped)}
          {unit}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-bg">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: fill }}
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={reduce ? { duration: 0 } : { duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
        />
      </div>
    </div>
  );
}

export function Ring({ value, size = 160, stroke = 8, label, color }) {
  const clamped = Math.min(100, Math.max(0, value ?? 0));
  const stat = pickColor(label, clamped, color);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const target = circumference * (1 - clamped / 100);
  const reduce = useReducedMotion();

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} stroke="var(--neutral-bg)" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke={stat}
          strokeDasharray={circumference}
          initial={reduce ? false : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: target }}
          transition={reduce ? { duration: 0 } : { duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
        <span className="text-2xl font-semibold leading-none tracking-[-0.02em] text-fg sm:text-3xl">
          {Math.round(clamped)}%
        </span>
        {label ? <span className="mt-1 text-xs text-muted-fg">{label}</span> : null}
      </div>
    </div>
  );
}
