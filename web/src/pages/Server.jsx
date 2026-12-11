import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Server as ServerIcon, ArrowDown, ArrowUp, HardDrive } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Ring, Meter } from '../components/ui/Meter.jsx';
import { Sparkline } from '../components/ui/Sparkline.jsx';
import { Skeleton, SkeletonRows } from '../components/ui/Skeleton.jsx';
import { StatusPill } from '../components/ui/StatusPill.jsx';
import { useServer } from '../context/ServerContext.jsx';
import { useSystemStats } from '../hooks/useSystemStats.js';
import { formatBytes, formatUptime, formatUptimeMs } from '../lib/format.js';

const SORT_OPTIONS = [
  { key: 'memory', label: 'Memory' },
  { key: 'diskBytes', label: 'Folder size' },
];

const COLS = 'sm:grid-cols-[1.3fr_90px_70px_100px_80px_90px_100px_100px]';

function InfoChip({ label, value }) {
  return (
    <div className="card-subtle rounded-lg px-4 py-2.5">
      <p className="text-xs text-muted-fg">{label}</p>
      <p className="truncate text-sm font-medium text-fg">{value}</p>
    </div>
  );
}

function RingCard({ label, value, sublabel, data, color }) {
  return (
    <div className="card flex flex-col items-center justify-between gap-3 rounded-lg p-5 text-center">
      <Ring value={value} size={135} stroke={10} label={label} />
      {sublabel ? (
        <span className="rounded-md bg-surface-subtle px-3 py-1 font-mono text-xs text-muted-fg">
          {sublabel}
        </span>
      ) : null}
      <div className="w-full pt-1 flex justify-center">
        <Sparkline data={data} width={160} height={32} color={color} />
      </div>
    </div>
  );
}

function AppDesktopRow({ app }) {
  const { serverPath } = useServer();
  return (
    <Link
      to={serverPath(`/apps/${app.appId}`)}
      className={`hidden sm:grid ${COLS} items-center gap-3 border-b border-divider px-5 py-3 text-sm transition-colors hover:bg-surface-subtle`}
    >
      <span className="truncate font-medium text-fg">{app.appName}</span>
      <span className="text-muted-fg">{app.pm2Status ?? '—'}</span>
      <span className="text-muted-fg">{app.cpu !== null && app.cpu !== undefined ? `${app.cpu}%` : '—'}</span>
      <span className="text-muted-fg">{formatBytes(app.memory)}</span>
      <span className="text-muted-fg">{app.restarts ?? '—'}</span>
      <span className="text-muted-fg">{formatUptimeMs(app.uptimeMs)}</span>
      <span className="text-muted-fg">{formatBytes(app.diskBytes)}</span>
      {app.healthMonitoring ? <StatusPill tone={app.health?.ok ? 'success' : 'danger'}>{app.health?.ok ? 'healthy' : 'unhealthy'}</StatusPill> : <span className="text-muted-fg">—</span>}
    </Link>
  );
}

function AppMobileCard({ app }) {
  const { serverPath } = useServer();
  return (
    <Link to={serverPath(`/apps/${app.appId}`)} className="card block space-y-2 rounded-lg p-4 sm:hidden">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-fg">{app.appName}</p>
        {app.healthMonitoring ? <StatusPill tone={app.health?.ok ? 'success' : 'danger'}>{app.health?.ok ? 'healthy' : 'unhealthy'}</StatusPill> : null}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-fg">
        <span>PM2: {app.pm2Status ?? '—'}</span>
        <span>CPU: {app.cpu !== null && app.cpu !== undefined ? `${app.cpu}%` : '—'}</span>
        <span>Memory: {formatBytes(app.memory)}</span>
        <span>Restarts: {app.restarts ?? '—'}</span>
        <span>Uptime: {formatUptimeMs(app.uptimeMs)}</span>
        <span>Disk: {formatBytes(app.diskBytes)}</span>
      </div>
    </Link>
  );
}

export function Server() {
  const { server } = useServer();
  const { system, error } = useSystemStats(server.id);
  const [sortKey, setSortKey] = useState('memory');
  const [sortDir, setSortDir] = useState('desc');

  const apps = useMemo(() => {
    const list = system?.apps ?? [];
    const sorted = [...list].sort((a, b) => (a[sortKey] ?? 0) - (b[sortKey] ?? 0));
    return sortDir === 'desc' ? sorted.reverse() : sorted;
  }, [system, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={ServerIcon} title="Resources">
        How much CPU, memory and disk the server and each app is using.
      </PageHeader>

      {!system && !error ? (
        <div role="status" aria-label="Loading server stats" className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-[58px] rounded-lg" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-[260px] rounded-lg" />
            ))}
          </div>
          <div className="card overflow-hidden rounded-lg">
            <SkeletonRows rows={4} />
          </div>
        </div>
      ) : !system ? (
        <EmptyState icon={ServerIcon} title="Server stats unavailable" description="Couldn't reach /system. Try refreshing the page." />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <InfoChip label="Hostname" value={system.info.hostname} />
            <InfoChip label="Platform" value={system.info.platform} />
            <InfoChip label="Uptime" value={formatUptime(system.info.uptimeSec)} />
            <InfoChip label="CPUs" value={system.info.cpuCount} />
            <InfoChip label="Node / PM2" value={`${system.info.nodeVersion} / ${system.info.pm2Version}`} />
            <InfoChip label="Nginx" value={system.info.nginxVersion ?? 'disabled'} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <RingCard
              label="CPU"
              value={system.current.cpuPct}
              sublabel={`load ${system.current.load1?.toFixed(2)} / ${system.current.load5?.toFixed(2)} / ${system.current.load15?.toFixed(2)}`}
              data={system.history.map((h) => h.cpuPct)}
              color="var(--metric-cpu)"
            />
            <RingCard
              label="RAM"
              value={(system.current.memUsed / system.current.memTotal) * 100}
              sublabel={`swap ${formatBytes(system.current.swapUsed)} / ${formatBytes(system.current.swapTotal)}`}
              data={system.history.map((h) => (h.memUsed / h.memTotal) * 100)}
              color="var(--metric-mem)"
            />
            <RingCard
              label="Disk"
              value={system.current.diskUsedPct}
              sublabel={system.disks?.[0] ? `${formatBytes(system.disks[0].used)} / ${formatBytes(system.disks[0].total)}` : undefined}
              data={system.history.map((h) => h.diskUsedPct)}
              color="var(--metric-disk)"
            />
          </div>

          <div className="card rounded-lg p-5">
            <div className="mb-4 flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-muted-fg" />
              <h2 className="text-sm font-semibold text-fg">Disks</h2>
            </div>
            <div className="space-y-4">
              {system.disks.map((d) => (
                <div key={d.mount}>
                  <div className="mb-1 flex items-center justify-between text-xs text-muted-fg">
                    <span className="font-mono">{d.mount}</span>
                    <span>
                      {formatBytes(d.used)} used · {formatBytes(d.free)} free of {formatBytes(d.total)}
                    </span>
                  </div>
                  <Meter value={(d.used / d.total) * 100} />
                </div>
              ))}
            </div>
          </div>

          <div className="card overflow-hidden rounded-lg">
            <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3">
              <h2 className="text-sm font-semibold text-fg">Apps</h2>
              <div className="hidden items-center justify-end gap-2 sm:flex">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => toggleSort(opt.key)}
                    className="flex min-h-[38px] items-center gap-1 rounded-md px-2 text-xs text-muted-fg transition-colors hover:text-fg"
                  >
                    Sort by {opt.label}
                    {sortKey === opt.key ? sortDir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" /> : null}
                  </button>
                ))}
              </div>
            </div>

            {apps.length === 0 ? (
              <p className="p-5 text-sm text-muted-fg">No apps yet.</p>
            ) : (
              <div className="space-y-3 p-3 sm:space-y-0 sm:p-0">
                <div className={`hidden ${COLS} gap-3 border-b border-border bg-surface-subtle px-5 py-2.5 text-xs text-muted-fg sm:grid`}>
                  <span>App</span>
                  <span>PM2</span>
                  <span>CPU</span>
                  <span>Memory</span>
                  <span>Restarts</span>
                  <span>Uptime</span>
                  <span>Folder</span>
                  <span>Health</span>
                </div>
                {apps.map((app) => (
                  <div key={app.appId}>
                    <AppDesktopRow app={app} />
                    <AppMobileCard app={app} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
