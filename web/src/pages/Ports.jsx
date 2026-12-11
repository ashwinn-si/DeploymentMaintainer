import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plug } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { SkeletonRows } from '../components/ui/Skeleton.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { StatusPill } from '../components/ui/StatusPill.jsx';
import { useServer } from '../context/ServerContext.jsx';
import { formatRelativeTime } from '../lib/format.js';

const POLL_MS = 10000;
const COLS = 'sm:grid-cols-[84px_minmax(0,1.6fr)_minmax(0,1.2fr)_minmax(0,1.3fr)_110px]';

function ConflictNote({ reason }) {
  if (!reason) return null;
  return (
    <p title={reason} className="mt-1 text-[11px] font-medium text-danger-fg">
      {reason}
    </p>
  );
}

function PathCell({ row }) {
  if (row.nginx && row.path) {
    return <span className="break-all font-mono text-xs text-fg-secondary">{row.path}/</span>;
  }
  return <StatusPill tone="warning">not published</StatusPill>;
}

// What is actually running behind the port: PM2 state plus whether anything is really listening on it.
function ProcessCell({ row }) {
  if (row.kind === 'static') {
    return <span className="text-xs text-muted-fg">Static files · no process</span>;
  }
  const status = row.pm2Status;
  const tone = status === 'online' ? 'success' : status === 'errored' ? 'danger' : 'warning';
  const label = status ?? 'not started';
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusPill tone={tone}>{label}</StatusPill>
        {row.healthMonitoring && row.health?.checkedAt ? (
          <StatusPill tone={row.health.ok ? 'success' : 'danger'}>{row.health.ok ? 'healthy' : 'unhealthy'}</StatusPill>
        ) : null}
      </div>
      <p className="text-[11px] text-muted-fg">
        {row.listening ? 'Port is accepting connections' : status === 'errored' ? 'Crashed: check the deploy log' : 'Nothing listening on this port'}
      </p>
    </div>
  );
}

function PortCell({ row }) {
  return (
    <div>
      <span className="font-mono text-sm font-semibold text-fg">{row.port ?? '—'}</span>
      {row.conflict ? <StatusPill tone="danger" className="mt-1">conflict</StatusPill> : null}
    </div>
  );
}

function AppCell({ row }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold text-fg">{row.appName}</p>
      <p className="truncate text-xs text-muted-fg">
        {row.repoFullName} @ {row.branch}
      </p>
    </div>
  );
}

function DesktopRow({ row }) {
  const { serverPath } = useServer();
  return (
    <Link
      to={serverPath(`/apps/${row.appId}`)}
      className={`hidden sm:grid ${COLS} items-start gap-4 border-b border-divider px-5 py-4 transition-colors hover:bg-surface-subtle`}
    >
      <div>
        <PortCell row={row} />
        <ConflictNote reason={row.conflict} />
      </div>
      <AppCell row={row} />
      <div className="pt-0.5">
        <PathCell row={row} />
      </div>
      <ProcessCell row={row} />
      <span className="pt-0.5 text-xs text-muted-fg">{formatRelativeTime(row.lastDeployedAt)}</span>
    </Link>
  );
}

function MobileCard({ row }) {
  const { serverPath } = useServer();
  return (
    <Link
      to={serverPath(`/apps/${row.appId}`)}
      className="card block space-y-3 rounded-lg p-4 sm:hidden"
    >
      <div className="flex items-start justify-between gap-3">
        <AppCell row={row} />
        <PortCell row={row} />
      </div>
      <ProcessCell row={row} />
      <div className="flex flex-wrap items-center gap-2">
        <PathCell row={row} />
        <span className="text-xs text-muted-fg">Deployed {formatRelativeTime(row.lastDeployedAt)}</span>
      </div>
      <ConflictNote reason={row.conflict} />
    </Link>
  );
}

export function Ports() {
  const { api } = useServer();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const result = await api.ports.list();
        if (!cancelled) setData(result);
      } catch {
        // keep whatever we last had on a transient error
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [api]);

  const rows = data?.rows ?? [];

  return (
    <div className="space-y-6">
      <PageHeader icon={Plug} title="Ports & routes">
        Each backend listens on a port; Nginx publishes every app under a URL path. This shows both, and flags clashes.
      </PageHeader>

      {!loading && !data ? (
        <EmptyState icon={Plug} title="Couldn't load ports" description="Try refreshing the page." />
      ) : (
        <div className="card overflow-hidden rounded-lg">
          <div className={`hidden ${COLS} gap-4 border-b border-border bg-surface-subtle px-5 py-2.5 text-xs text-muted-fg sm:grid`}>
            <span>Port</span>
            <span>App</span>
            <span>Public URL path</span>
            <span>Process</span>
            <span>Last deploy</span>
          </div>

          {loading && !data ? (
            <SkeletonRows rows={5} />
          ) : (
            <div className="space-y-3 p-3 sm:space-y-0 sm:p-0">
              <div className="rounded-lg bg-accent-soft p-4 sm:rounded-none sm:border-0 sm:border-b sm:border-divider sm:bg-transparent sm:px-5 sm:py-4">
                <div className={`grid grid-cols-[auto_1fr] items-start gap-4 ${COLS} sm:items-start`}>
                  <span className="font-mono text-sm font-semibold text-accent">{data?.dashboard?.port ?? '—'}</span>
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-fg">
                      Deploy Maintainer
                      <span className="rounded-md bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium text-accent">this dashboard</span>
                    </p>
                    <p className="text-xs text-muted-fg sm:hidden">Served at /</p>
                  </div>
                  <span className="hidden font-mono text-xs text-fg-secondary sm:inline sm:pt-0.5">/</span>
                  <span className="hidden text-xs text-muted-fg sm:inline">Running (you are here)</span>
                  <span className="hidden sm:inline" />
                </div>
              </div>

              {rows.map((row) => (
                <div key={row.appId}>
                  <DesktopRow row={row} />
                  <MobileCard row={row} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
