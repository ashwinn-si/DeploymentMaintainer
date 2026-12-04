import { Link } from 'react-router-dom';
import { StatusPill, statusTone } from './ui/StatusPill.jsx';
import { useServer } from '../context/ServerContext.jsx';
import { formatRelativeTime, formatDuration, shortSha } from '../lib/format.js';

const MODE_LABEL = { update: 'Update', fresh: 'Fresh', rollback: 'Rollback' };

const TAG_TONE = {
  warning: 'bg-[var(--warning-bg)] text-[var(--warning-fg)]',
  success: 'bg-[var(--success-bg)] text-[var(--success-fg)]',
  danger: 'bg-[var(--danger-bg)] text-[var(--danger-fg)]',
};

function TagChip({ tone, children }) {
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${TAG_TONE[tone]}`}>{children}</span>;
}

// One compact table-like row; rows are stacked inside a divided `.card` by the caller.
export function DeploymentRow({ deployment, showApp = false }) {
  const { serverPath } = useServer();
  const { tone, pulse } = statusTone(deployment.status);
  return (
    <Link
      to={serverPath(`/deployments/${deployment.id}`)}
      className="flex flex-col gap-2 border-b border-[var(--divider)] px-4 py-3 transition-colors last:border-b-0 hover:bg-[var(--surface-subtle)] sm:flex-row sm:items-center sm:gap-4"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <StatusPill tone={tone} pulse={pulse}>
          {deployment.status}
        </StatusPill>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-[var(--text)]">
            <span className="font-mono text-[13px]">#{deployment.number}</span>
            {showApp ? <span className="truncate">{deployment.appName}</span> : null}
            {deployment.rollbackOf ? <TagChip tone="warning">rollback</TagChip> : null}
            {deployment.restoredPrevious ? <TagChip tone="success">previous restored</TagChip> : null}
            {deployment.autoRollbackOf ? <TagChip tone="danger">auto-rollback</TagChip> : null}
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
            <span className="max-w-[160px] truncate rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[var(--accent)]">{deployment.branch}</span>
            <span>{MODE_LABEL[deployment.mode] ?? deployment.mode}</span>
            <span className="font-mono">{shortSha(deployment.commitSha)}</span>
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-4 text-xs text-[var(--text-muted)] sm:justify-end">
        <span className="tabular-nums">{formatDuration(deployment.durationMs)}</span>
        <span className="w-20 text-right sm:w-24">{formatRelativeTime(deployment.createdAt)}</span>
      </div>
    </Link>
  );
}
