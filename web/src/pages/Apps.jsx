import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LayoutGrid, Plus, Rocket, ExternalLink, Clock, Activity, Server as ServerIcon, ArrowUpCircle, Hourglass } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Button } from '../components/ui/Button.jsx';
import { IconTile } from '../components/ui/IconTile.jsx';
import { SkeletonRows } from '../components/ui/Skeleton.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { StatusPill, statusTone } from '../components/ui/StatusPill.jsx';
import { ActivityPanel } from '../components/ActivityPanel.jsx';
import { ServerHealthCard } from '../components/ServerHealthCard.jsx';
import { ApiError } from '../api.js';
import { useServer } from '../context/ServerContext.jsx';
import { useSystemStats } from '../hooks/useSystemStats.js';
import { formatRelativeTime, formatUptime, publicUrl, shortSha } from '../lib/format.js';

const AVATAR_TONES = ['orange', 'indigo', 'teal', 'fuchsia'];
const COLS = 'sm:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1.1fr)_minmax(0,0.8fr)_104px]';

function AppRow({ app, index, onDeploy }) {
  const { server, serverPath } = useServer();
  const fullUrl = publicUrl(server.url, app.path);
  const { tone, pulse } = statusTone(app.status);
  const queued = app.queuePosition != null;
  const deploying = Boolean(app.activeDeploymentId) && !queued;
  const updates = !app.activeDeploymentId && app.updatesAvailable > 0 ? app.updatesAvailable : 0;
  const isSite = app.kind === 'static';
  const showHealth = app.healthMonitoring && app.status !== 'not_deployed';

  // The whole row is one link; interactive children sit above it and opt back in to pointer events.
  return (
    <div className="relative border-b border-divider px-4 py-4 last:border-b-0 hover:bg-surface-subtle sm:px-5 sm:min-w-[660px]">
      <Link to={serverPath(`/apps/${app.id}`)} className="absolute inset-0 z-0" aria-label={`Open ${app.name}`} />

      <div className={`pointer-events-none relative z-10 grid grid-cols-1 items-center gap-3 ${COLS} sm:gap-4`}>
        <div className="flex min-w-0 items-center gap-3">
          <IconTile tone={AVATAR_TONES[index % AVATAR_TONES.length]}>{(app.name || '?')[0]}</IconTile>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-fg">{app.name}</p>
            <p className="truncate font-mono text-xs text-muted-fg">{fullUrl ?? 'localhost only'}</p>
          </div>
        </div>

        <div className="min-w-0 text-[13px]">
          <p className="truncate text-fg-secondary">{app.repoFullName ?? 'Pasted or uploaded'}</p>
          <div className="mt-0.5 flex items-center gap-1.5">
            {app.repoFullName ? <span className="max-w-[120px] truncate rounded bg-accent-soft px-1.5 py-px font-mono text-[11px] text-accent">{app.branch}</span> : null}
            <span className="font-mono text-xs text-muted-fg">{shortSha(app.currentCommitSha)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {queued ? (
            <StatusPill tone="neutral" className="whitespace-nowrap">
              <Hourglass className="h-3 w-3" />
              {`Queue #${app.queuePosition}`}
            </StatusPill>
          ) : (
            <StatusPill tone={tone} pulse={pulse}>
              {app.status.replace('_', ' ')}
            </StatusPill>
          )}
          {updates > 0 ? (
            <StatusPill tone="warning" className="whitespace-nowrap">
              <ArrowUpCircle className="h-3 w-3" />
              {updates >= 100 ? '100+' : updates} new {updates === 1 ? 'change' : 'changes'}
            </StatusPill>
          ) : null}
          {showHealth ? (
            <StatusPill tone={app.health?.ok ? 'success' : 'danger'}>{app.health?.ok ? 'healthy' : 'unhealthy'}</StatusPill>
          ) : null}
        </div>

        <p className="flex items-center gap-1.5 text-[13px] text-muted-fg">
          <Clock className="h-3.5 w-3.5 shrink-0 sm:hidden" />
          {formatRelativeTime(app.lastDeployedAt)}
        </p>

        <div className="pointer-events-auto flex items-center gap-2 sm:flex-col sm:items-stretch sm:gap-1">
          <Button type="button" variant="ghost" size="sm" loading={deploying} disabled={queued} onClick={() => onDeploy(app)}>
            {deploying ? null : queued ? <Hourglass className="h-3.5 w-3.5" /> : <Rocket className="h-3.5 w-3.5" />}
            {queued ? 'Queued' : deploying ? 'Deploying' : 'Deploy'}
          </Button>
          {/* Backends are APIs, not pages, so a "Visit" link would only open a blank response. */}
          {isSite && fullUrl ? (
            <a
              href={fullUrl}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-8 items-center justify-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-muted-fg transition-colors hover:bg-surface-subtle hover:text-fg"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Visit
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Apps() {
  const { activeDeployments = [] } = useOutletContext() ?? {};
  const navigate = useNavigate();
  const { api, server, serverPath } = useServer();
  const { system } = useSystemStats(server.id);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api.apps.list();
      setApps(data.apps);
    } catch {
      // keep previous list; page still renders with what it has
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load, activeDeployments.length]);

  // New commits and queue positions change without any click here, so keep the table fresh.
  useEffect(() => {
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const handleDeploy = async (app) => {
    try {
      const { deployment } = await api.apps.deploy(app.id, { mode: 'update' });
      toast.success(
        <span className="flex items-center gap-2">
          <span>{deployment.status === 'queued' ? `Added to the build queue · ${app.name}` : `Deploy started · ${app.name}`}</span>
          <button type="button" onClick={() => navigate(serverPath(`/deployments/${deployment.id}`))} className="font-semibold text-accent hover:underline">
            View log
          </button>
        </span>
      );
      load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to start deployment');
    }
  };

  const healthy = apps.filter((a) => a.status === 'online').length;
  const lastDeployed = apps.reduce((latest, a) => (a.lastDeployedAt && (!latest || a.lastDeployedAt > latest) ? a.lastDeployedAt : latest), null);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Apps"
        actions={
          <>
            <Link to={serverPath('/settings')}>
              <Button variant="ghost" size="md">Import</Button>
            </Link>
            <Link to={serverPath('/new')}>
              <Button size="md">
                <Plus className="h-4 w-4" />
                New app
              </Button>
            </Link>
          </>
        }
      >
        Every app deployed on this server.
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Apps" value={apps.length} sub={`${healthy} healthy`} subTone="success" icon={LayoutGrid} tone="orange" />
        <StatCard label="Deploying now" value={activeDeployments.length} sub={activeDeployments.length ? 'in progress' : 'idle'} icon={Activity} tone="blue" />
        <StatCard label="Last deploy" value={formatRelativeTime(lastDeployed)} sub="most recent app" icon={Rocket} tone="indigo" />
        <StatCard label="Server uptime" value={formatUptime(system?.info?.uptimeSec)} sub="since last reboot" icon={ServerIcon} tone="teal" />
      </div>

      <div className="flex flex-wrap gap-6">
        <section className="min-w-0 flex-[999_1_560px]">
          {!loading && apps.length === 0 ? (
            <EmptyState
              icon={LayoutGrid}
              title="No apps yet"
              description="Deploy your first app from a GitHub repo."
              action={
                <Link to={serverPath('/new')}>
                  <Button>
                    <Plus className="h-4 w-4" />
                    New app
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="card overflow-x-auto rounded-lg">
              <div className={`hidden min-w-[660px] gap-4 border-b border-border bg-surface-subtle px-5 py-2.5 text-xs text-muted-fg sm:grid ${COLS}`}>
                <span>Name</span>
                <span>Source</span>
                <span>Status</span>
                <span>Last deploy</span>
                <span />
              </div>
              {loading ? <SkeletonRows rows={5} className="min-w-[660px]" /> : null}
              {apps.map((app, i) => (
                <AppRow key={app.id} app={app} index={i} onDeploy={handleDeploy} />
              ))}
            </div>
          )}
        </section>

        <aside className="flex flex-[1_1_280px] flex-col gap-6">
          <ActivityPanel active={activeDeployments} />
          <ServerHealthCard />
        </aside>
      </div>
    </div>
  );
}
