import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AppWindow, Rocket, RotateCw, Square, Copy, Check, Trash2, ExternalLink, RefreshCw, ArrowUpCircle } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { GlassCard } from '../components/ui/GlassCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { Toggle } from '../components/ui/Toggle.jsx';
import { StatusPill, statusTone } from '../components/ui/StatusPill.jsx';
import { Loader } from '../components/ui/Loader.jsx';
import { Skeleton, SkeletonRows } from '../components/ui/Skeleton.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EnvEditor } from '../components/EnvEditor.jsx';
import { StepsEditor } from '../components/StepsEditor.jsx';
import { DeployDialog } from '../components/DeployDialog.jsx';
import { DuplicateDialog } from '../components/DuplicateDialog.jsx';
import { RootDirModal, displayRootDir } from '../components/RootDirPicker.jsx';
import { DeploymentRow } from '../components/DeploymentRow.jsx';
import { CommitHistory } from '../components/CommitHistory.jsx';
import { SiteFilesTab } from '../components/SiteFilesTab.jsx';
import { ApiError } from '../api.js';
import { LogExport } from '../components/LogExport.jsx';
import { useServer } from '../context/ServerContext.jsx';
import { formatBytes, formatDuration, formatRelativeTime, shortSha, githubCommitUrl, publicUrl, sourceLabel } from '../lib/format.js';

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'environment', label: 'Environment' },
  { value: 'steps', label: 'Steps' },
  { value: 'deployments', label: 'Deployments' },
  { value: 'commits', label: 'Commits' },
  { value: 'logs', label: 'Runtime logs' },
];
// Static sites have no process, so no runtime logs.
const STATIC_TABS = TABS.filter((t) => t.value !== 'logs');
// Pasted sites have no repository or build either, so no environment and no commits; their files are edited here.
const PASTED_TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'files', label: 'Files' },
  { value: 'steps', label: 'Steps' },
  { value: 'deployments', label: 'Deployments' },
];

function tabsFor(app) {
  if (app?.source === 'paste') return PASTED_TABS;
  return app?.kind === 'static' ? STATIC_TABS : TABS;
}

function Field({ label, children }) {
  return (
    <div>
      <p className="mb-0.5 text-[13px] text-[var(--text-muted)]">{label}</p>
      <div className="text-sm text-[var(--text)]">{children}</div>
    </div>
  );
}

// Runtime logs arrive oldest-first; show the tail (newest line) at the top.
function newestFirst(text) {
  return text ? text.replace(/\n+$/, '').split('\n').reverse().join('\n') : '';
}

function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Could not copy');
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] ui-transition hover:text-[var(--text)]"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-[var(--success-fg)]" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

function OverviewTab({ app, serverUrl, onEditRootDir, editingRootDir, onToggleStaged, togglingStaged }) {
  const commitUrl = githubCommitUrl(app.repoFullName, app.currentCommitSha);
  const fullUrl = publicUrl(serverUrl, app.path);
  const pasted = app.source === 'paste';
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
      {pasted ? <Field label="Source">Pasted or uploaded</Field> : (
      <>
      <Field label="Repository">
        <a href={`https://github.com/${app.repoFullName}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[var(--accent)] hover:underline">
          {app.repoFullName}
          <ExternalLink className="h-3 w-3" />
        </a>
      </Field>
      <Field label="Branch">{app.branch}</Field>
      <Field label="Root directory">
        <span className="flex items-center gap-2">
          <span className="font-mono">{displayRootDir(app.rootDir)}</span>
          <button
            type="button"
            onClick={onEditRootDir}
            disabled={editingRootDir}
            className="text-xs font-semibold text-[var(--accent)] hover:underline disabled:opacity-50"
          >
            Edit
          </button>
        </span>
      </Field>
      </>
      )}
      <Field label="Staged deploys">
        <span className="flex flex-col gap-1">
          <Toggle
            checked={app.stagedDeploys !== false}
            onChange={onToggleStaged}
            disabled={togglingStaged}
            label={app.stagedDeploys !== false ? 'On' : 'Off'}
          />
          <span className="text-xs text-[var(--text-muted)]">
            {app.stagedDeploys !== false
              ? 'Builds and tests in a separate folder; the live version is swapped out only if that passes.'
              : 'Deploys run in the live folder (a failed build can leave it broken).'}
          </span>
        </span>
      </Field>
      <Field label={pasted ? 'Version' : 'Commit'}>
        {commitUrl ? (
          <a href={commitUrl} target="_blank" rel="noreferrer" className="font-mono text-[var(--accent)] hover:underline">
            {shortSha(app.currentCommitSha)}
          </a>
        ) : (
          <span className="font-mono">{shortSha(app.currentCommitSha)}</span>
        )}
      </Field>
      <Field label="Type">{app.kind === 'static' ? 'Static site' : 'Node server'}</Field>
      <Field label="Path">{app.path ?? 'localhost only'}</Field>
      <Field label="Full URL">
        {fullUrl ? (
          <span className="flex items-start gap-1">
            <a href={fullUrl} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-1 break-all font-mono text-[var(--accent)] hover:underline">
              {fullUrl}
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
            <CopyButton text={fullUrl} label="Copy URL" />
          </span>
        ) : (
          '—'
        )}
      </Field>
      {app.kind === 'static' ? null : (
        <>
          <Field label="Port">{app.port}</Field>
          <Field label="Node version">{app.nodeVersion}</Field>
          <Field label="PM2 status">{app.pm2?.status ?? '—'}</Field>
          <Field label="CPU">{app.pm2?.cpu !== null ? `${app.pm2.cpu}%` : '—'}</Field>
          <Field label="Memory">{formatBytes(app.pm2?.memory)}</Field>
          <Field label="Restarts">{app.pm2?.restarts ?? '—'}</Field>
          <Field label="Uptime">{formatDuration(app.pm2?.uptimeMs)}</Field>
        </>
      )}
      <Field label="Disk usage">{formatBytes(app.diskBytes)}</Field>
      <Field label="Last deployed">{formatRelativeTime(app.lastDeployedAt)}</Field>
    </div>
  );
}

function UpdateBanner({ app, updates, onDeploy }) {
  const { behindBy, commits } = updates;
  const plural = behindBy === 1 ? 'commit' : 'commits';
  return (
    <div className="rounded-lg border border-[var(--warning-fg)]/30 bg-[var(--warning-bg)] px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <ArrowUpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--warning-fg)]" />
          <div className="space-y-2">
            <p className="text-sm font-medium text-[var(--text)]">
              {behindBy >= 100 ? '100+' : behindBy} new {plural} on {app.branch} since{' '}
              <span className="font-mono">{shortSha(app.currentCommitSha)}</span>
            </p>
            <ul className="space-y-1">
              {commits.map((c) => (
                <li key={c.sha} className="text-[13px] text-[var(--text-secondary)]">
                  <a href={githubCommitUrl(app.repoFullName, c.sha)} target="_blank" rel="noreferrer" className="font-mono text-[var(--accent)] hover:underline">
                    {shortSha(c.sha)}
                  </a>{' '}
                  {c.message}
                  <span className="text-[var(--text-muted)]">
                    {c.author ? ` · ${c.author}` : ''}
                    {c.date ? ` · ${formatRelativeTime(c.date)}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Button size="sm" onClick={onDeploy}>
          <Rocket className="h-4 w-4" />
          Deploy latest
        </Button>
      </div>
    </div>
  );
}

export function AppDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { api, serverPath, server } = useServer();
  const [searchParams, setSearchParams] = useSearchParams();
  const [app, setApp] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(null);
  const [deployOpen, setDeployOpen] = useState(false);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [rootDirOpen, setRootDirOpen] = useState(false);
  const [deployments, setDeployments] = useState([]);
  const [runtimeLogs, setRuntimeLogs] = useState({ out: '', err: '' });
  const [logStream, setLogStream] = useState('out');
  const [logsLoading, setLogsLoading] = useState(false);
  const [updates, setUpdates] = useState(null);
  const [commits, setCommits] = useState(null);
  const [commitsLoading, setCommitsLoading] = useState(false);
  const [commitsError, setCommitsError] = useState(null);

  const tab = tabsFor(app).some((t) => t.value === searchParams.get('tab')) ? searchParams.get('tab') : 'overview';
  const setTab = (value) => setSearchParams((prev) => ({ ...Object.fromEntries(prev), tab: value }));

  const load = useCallback(async () => {
    try {
      const data = await api.apps.get(id);
      setApp(data.app);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setNotFound(true);
    }
  }, [api, id]);

  useEffect(() => {
    load();
  }, [load]);

  // Re-check for newer commits whenever the deployed commit changes. Best effort: GitHub errors just hide the banner.
  const deployedSha = app?.currentCommitSha;
  useEffect(() => {
    setUpdates(null);
    if (!deployedSha) return;
    api.apps
      .updates(id)
      .then(setUpdates)
      .catch(() => {});
  }, [api, id, deployedSha]);

  useEffect(() => {
    if (tab === 'deployments') {
      api.apps
        .deployments(id)
        .then((data) => setDeployments(data.deployments))
        .catch(() => {});
    }
  }, [api, tab, id]);

  const loadLogs = useCallback(() => {
    setLogsLoading(true);
    api.apps
      .logs(id)
      .then((data) => setRuntimeLogs({ out: data.out ?? data.text ?? '', err: data.err ?? '' }))
      .catch(() => setRuntimeLogs({ out: 'Could not load runtime logs.', err: '' }))
      .finally(() => setLogsLoading(false));
  }, [api, id]);

  useEffect(() => {
    if (tab === 'logs') loadLogs();
  }, [tab, loadLogs]);

  const loadCommits = useCallback(() => {
    setCommitsLoading(true);
    setCommitsError(null);
    api.apps
      .commits(id)
      .then(setCommits)
      .catch((err) => setCommitsError(err instanceof ApiError ? err.message : 'Could not load commits.'))
      .finally(() => setCommitsLoading(false));
  }, [api, id]);

  useEffect(() => {
    if (tab === 'commits') loadCommits();
  }, [tab, loadCommits]);

  const runAction = async (action, fn) => {
    setBusy(action);
    try {
      await fn();
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  };

  const handleSaveEnv = (env) => runAction('env', async () => {
    await api.apps.update(id, { env });
    toast.success('Environment saved — takes effect on the next deploy');
  });

  const handleSaveSteps = (steps) => runAction('steps', async () => {
    await api.apps.update(id, { steps });
    toast.success('Steps saved — takes effect on the next deploy');
  });

  const handleSaveRootDir = (rootDir) => {
    if (rootDir === (app.rootDir ?? '')) return;
    return runAction('rootDir', async () => {
      await api.apps.update(id, { rootDir });
      toast.success('Saved — redeploy to apply');
    });
  };

  const handleToggleStaged = (enabled) =>
    runAction('staged', async () => {
      await api.apps.update(id, { stagedDeploys: enabled });
      toast.success(enabled ? 'Staged deploys on' : 'Staged deploys off — deploys run in the live folder');
    });

  const handleDelete = async () => {
    setBusy('delete');
    try {
      await api.apps.remove(id, app.name);
      toast.success(`${app.name} deleted`);
      navigate(serverPath('/'));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete app');
      setBusy(null);
    }
  };

  if (notFound) {
    return (
      <div className="space-y-6">
        <PageHeader icon={AppWindow} eyebrow="App" title="Not found">
          This app doesn't exist, or was deleted.
        </PageHeader>
      </div>
    );
  }

  if (!app) {
    return (
      <div role="status" aria-label="Loading app" className="space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-7 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-[88px] rounded-lg" />
          ))}
        </div>
        <div className="card overflow-hidden rounded-lg">
          <SkeletonRows rows={4} />
        </div>
      </div>
    );
  }

  const { tone, pulse } = statusTone(app.status);
  const deploying = Boolean(app.activeDeploymentId);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={AppWindow}
        eyebrow="App"
        title={app.name}
        actions={
          <>
            <Button size="sm" loading={deploying} onClick={() => setDeployOpen(true)}>
              <Rocket className="h-4 w-4" />
              Deploy
            </Button>
            {app.kind === 'static' ? null : (
              <>
                <Button size="sm" variant="ghost" loading={busy === 'restart'} onClick={() => runAction('restart', () => api.apps.restart(id))}>
                  <RotateCw className="h-4 w-4" />
                  Restart
                </Button>
                <Button size="sm" variant="ghost" loading={busy === 'stop'} onClick={() => runAction('stop', () => api.apps.stop(id))}>
                  <Square className="h-4 w-4" />
                  Stop
                </Button>
              </>
            )}
            <Button size="sm" variant="ghost" onClick={() => setDuplicateOpen(true)}>
              <Copy className="h-4 w-4" />
              Duplicate
            </Button>
            <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </>
        }
      >
        <span className="flex flex-wrap items-center gap-2">
          <StatusPill tone={tone} pulse={pulse}>
            {app.status.replace('_', ' ')}
          </StatusPill>
          {app.healthMonitoring ? <StatusPill tone={app.health?.ok ? 'success' : 'danger'}>{app.health?.ok ? 'healthy' : 'unhealthy'}</StatusPill> : null}
          <span>
            {sourceLabel(app)}
          </span>
        </span>
      </PageHeader>

      {updates && updates.behindBy > 0 ? <UpdateBanner app={app} updates={updates} onDeploy={() => setDeployOpen(true)} /> : null}

      <Tabs tabs={tabsFor(app)} value={tab} onChange={setTab} />

      <GlassCard variant="mid">
        {tab === 'overview' ? <OverviewTab app={app} serverUrl={server?.url} onEditRootDir={() => setRootDirOpen(true)} editingRootDir={busy === 'rootDir'} onToggleStaged={handleToggleStaged} togglingStaged={busy === 'staged'} /> : null}
        {tab === 'files' ? <SiteFilesTab app={app} /> : null}
        {tab === 'environment' ? (
          <div className="space-y-4">
            <EnvEditorSaveable initial={app.env} onSave={handleSaveEnv} busy={busy === 'env'} />
          </div>
        ) : null}
        {tab === 'steps' ? <StepsEditorSaveable initial={app.steps} kind={app.kind} port={app.port} onSave={handleSaveSteps} busy={busy === 'steps'} /> : null}
        {tab === 'deployments' ? (
          <div>
            {deployments.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No deployments yet.</p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-[var(--border)]">
                {deployments.map((d) => (
                  <DeploymentRow key={d.id} deployment={d} />
                ))}
              </div>
            )}
          </div>
        ) : null}
        {tab === 'commits' ? (
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" variant="ghost" loading={commitsLoading} onClick={loadCommits}>
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
            </div>
            <CommitHistory data={commits} loading={commitsLoading} error={commitsError} repoFullName={app.repoFullName} branch={app.branch} />
          </div>
        ) : null}
        {tab === 'logs' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <Tabs
                tabs={[
                  { value: 'out', label: 'Output' },
                  { value: 'err', label: runtimeLogs.err ? 'Errors •' : 'Errors' },
                ]}
                value={logStream}
                onChange={setLogStream}
                variant="segmented"
              />
              <Button size="sm" variant="ghost" loading={logsLoading} onClick={loadLogs}>
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
            </div>
            {logsLoading && !runtimeLogs.out && !runtimeLogs.err ? <Loader size="sm" label="Loading logs…" /> : (
            <pre className={`custom-scrollbar max-h-[60vh] overflow-y-auto whitespace-pre-wrap break-all rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3 font-mono text-[12px] leading-relaxed ${logStream === 'err' ? 'text-[var(--danger-fg)]' : 'text-[var(--text-secondary)]'}`}>
              {newestFirst(runtimeLogs[logStream]) || (logStream === 'err' ? 'No errors logged.' : 'No output yet.')}
            </pre>
            )}
            <LogExport appId={id} appName={app.name} />
          </div>
        ) : null}
      </GlassCard>

      <DeployDialog open={deployOpen} onClose={() => setDeployOpen(false)} app={app} />
      <DuplicateDialog open={duplicateOpen} onClose={() => setDuplicateOpen(false)} app={app} />
      <RootDirModal
        open={rootDirOpen}
        onClose={() => setRootDirOpen(false)}
        repoFullName={app.repoFullName}
        branch={app.branch}
        value={app.rootDir ?? ''}
        onSelect={handleSaveRootDir}
      />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title={`Delete ${app.name}`}
        description="This stops the app (or unpublishes the site), removes it from PM2 and Nginx, and deletes its folder and deployment history. This can't be undone."
        confirmLabel="Delete app"
        tone="danger"
        confirmText={app.name}
        loading={busy === 'delete'}
      />
    </div>
  );
}

function EnvEditorSaveable({ initial, onSave, busy }) {
  const [env, setEnv] = useState(initial);
  const dirty = JSON.stringify(env) !== JSON.stringify(initial);
  return (
    <div className="space-y-4">
      <EnvEditor value={env} onChange={setEnv} />
      <div className="flex justify-end">
        <Button size="sm" disabled={!dirty} loading={busy} onClick={() => onSave(env)}>
          Save environment
        </Button>
      </div>
    </div>
  );
}

function StepsEditorSaveable({ initial, kind, port, onSave, busy }) {
  const [steps, setSteps] = useState(initial);
  const dirty = JSON.stringify(steps) !== JSON.stringify(initial);
  return (
    <div className="space-y-4">
      <StepsEditor value={steps} onChange={setSteps} kind={kind} port={port} />
      <div className="flex justify-end">
        <Button size="sm" disabled={!dirty} loading={busy} onClick={() => onSave(steps)}>
          Save steps
        </Button>
      </div>
    </div>
  );
}
