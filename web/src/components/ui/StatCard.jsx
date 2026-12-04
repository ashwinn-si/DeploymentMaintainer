import { IconTile } from './IconTile.jsx';

const SUB_TONES = {
  success: 'text-success-fg',
  danger: 'text-danger-fg',
  muted: 'text-muted-fg',
};

export function StatCard({ label, value, sub, subTone = 'muted', icon, tone = 'orange', className = '' }) {
  return (
    <div className={['card p-4', className].join(' ')}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] text-muted-fg">{label}</p>
        {icon ? <IconTile tone={tone} icon={icon} /> : null}
      </div>
      <p className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-fg">{value}</p>
      {sub ? <p className={['mt-0.5 text-xs', SUB_TONES[subTone] ?? SUB_TONES.muted].join(' ')}>{sub}</p> : null}
    </div>
  );
}
