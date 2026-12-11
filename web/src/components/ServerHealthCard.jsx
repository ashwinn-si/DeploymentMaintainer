import { Link } from 'react-router-dom';
import { Meter } from './ui/Meter.jsx';
import { Skeleton } from './ui/Skeleton.jsx';
import { useServer } from '../context/ServerContext.jsx';
import { useSystemStats } from '../hooks/useSystemStats.js';
import { formatUptime } from '../lib/format.js';

// Compact summary card for the Apps home page, sharing the same polled
// /system data as the Server page and the disk banner. Renders nothing if
// the endpoint isn't available (or hasn't resolved yet).
export function ServerHealthCard() {
  const { server, serverPath } = useServer();
  const { system, error } = useSystemStats(server.id);

  if (!system && !error) {
    return (
      <div role="status" aria-label="Loading server stats" className="card space-y-4 rounded-lg p-5">
        <Skeleton className="h-4 w-1/4" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-3 w-full" />
        ))}
      </div>
    );
  }
  if (!system) return null;

  const { current, disks, info } = system;
  const disk = disks?.[0];
  const diskPct = disk ? (disk.used / disk.total) * 100 : 0;
  const memPct = (current.memUsed / current.memTotal) * 100;

  return (
    <Link to={serverPath('/server')} className="card block rounded-lg p-5 transition-colors hover:border-border-strong">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-fg">Server</h2>
        <span className="text-xs text-muted-fg">
          load {current.load1?.toFixed(2)} · up {formatUptime(info?.uptimeSec)}
        </span>
      </div>
      <div className="space-y-3.5">
        <Meter label="CPU" value={current.cpuPct} />
        <Meter label="Memory" value={memPct} />
        <Meter label="Disk" value={diskPct} />
      </div>
    </Link>
  );
}
