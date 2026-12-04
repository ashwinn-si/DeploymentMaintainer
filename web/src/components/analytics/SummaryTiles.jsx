import { Activity, AlertTriangle, BarChart3 } from 'lucide-react';
import { formatCount, formatPercent } from './chartTheme.jsx';
import { StatCard } from '../ui/StatCard.jsx';

export function SummaryTiles({ data }) {
  const total = data.apps.reduce((sum, a) => sum + a.total, 0);
  const top = data.apps[0];
  const errors = data.status.s4xx + data.status.s5xx;
  const statusTotal = data.status.s2xx + data.status.s3xx + errors;
  const errorShare = statusTotal ? errors / statusTotal : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label="Total requests"
        value={formatCount(total)}
        sub={`across ${data.apps.length} app${data.apps.length === 1 ? '' : 's'}`}
        icon={BarChart3}
        tone="orange"
      />
      <StatCard
        label="Busiest app"
        value={top && top.total > 0 ? top.name : '—'}
        sub={top && top.total > 0 ? `${formatCount(top.total)} requests · ${formatPercent(top.total, total)} of traffic` : 'No traffic yet'}
        icon={Activity}
        tone="indigo"
      />
      <StatCard
        label="Error rate"
        value={formatPercent(errors, statusTotal)}
        sub={`${formatCount(errors)} of ${formatCount(statusTotal)} were 4xx or 5xx`}
        subTone={errorShare >= 0.02 ? 'danger' : 'muted'}
        icon={AlertTriangle}
        tone={errorShare >= 0.02 ? 'fuchsia' : 'teal'}
      />
    </div>
  );
}
