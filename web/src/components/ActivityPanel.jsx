import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Rocket } from 'lucide-react';
import { statusTone } from './ui/StatusPill.jsx';
import { EmptyState } from './ui/EmptyState.jsx';
import { SkeletonRows } from './ui/Skeleton.jsx';
import { useServer } from '../context/ServerContext.jsx';
import { formatRelativeTime } from '../lib/format.js';

const DOT = {
  info: 'bg-info-fg ring-info-bg',
  success: 'bg-success-fg ring-success-bg',
  warning: 'bg-warning-fg ring-warning-bg',
  danger: 'bg-danger-fg ring-danger-bg',
  neutral: 'bg-neutral-fg ring-neutral-bg',
};

function Dot({ tone = 'neutral', pulse = false }) {
  return <span className={['mt-1.5 h-2 w-2 shrink-0 rounded-full ring-[3px]', DOT[tone] ?? DOT.neutral, pulse ? 'animate-pulse' : ''].join(' ')} />;
}

function currentStepLabel(deployment) {
  const running = deployment.steps?.find((s) => s.status === 'running');
  if (running) return running.label ?? running.type;
  const lastDone = [...(deployment.steps ?? [])].reverse().find((s) => s.status === 'success' || s.status === 'failed');
  return lastDone ? `after ${lastDone.label ?? lastDone.type}` : 'starting…';
}

function LiveDeployRow({ deployment }) {
  const { api, serverPath } = useServer();
  const [lines, setLines] = useState([]);

  useEffect(() => {
    let cancelled = false;
    async function poll() {
      try {
        const data = await api.deployments.entries(deployment.id, -1, 500);
        if (!cancelled) setLines(data.entries.slice(-8));
      } catch {
        // keep last known lines on a transient error
      }
    }
    poll();
    const timer = setInterval(poll, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deployment.id]);

  return (
    <Link
      to={serverPath(`/deployments/${deployment.id}`)}
      className="block rounded-lg py-2 transition-colors hover:bg-surface-subtle"
    >
      <div className="flex gap-2.5 text-[13px]">
        <Dot tone="info" pulse />
        <div className="min-w-0 flex-1">
          <p className="truncate text-fg">
            <b className="font-medium">{deployment.appName}</b> deploying #{deployment.number}
          </p>
          <p className="text-xs text-muted-fg">
            {deployment.branch} · {currentStepLabel(deployment)}
          </p>
          <div className="custom-scrollbar mt-2 max-h-24 overflow-y-auto rounded-md border border-border bg-surface-subtle p-2 font-mono text-[11px] leading-relaxed text-fg-secondary">
            {lines.length === 0 ? <span className="text-muted-fg">Waiting for output…</span> : lines.map((l) => <div key={l.i}>{l.text}</div>)}
          </div>
        </div>
      </div>
    </Link>
  );
}

function FinishedRow({ deployment }) {
  const { serverPath } = useServer();
  const { tone } = statusTone(deployment.status);
  const verb = tone === 'success' ? 'deployed' : tone === 'danger' ? 'failed' : deployment.status;
  return (
    <Link
      to={serverPath(`/deployments/${deployment.id}`)}
      className="flex gap-2.5 rounded-lg py-2 text-[13px] transition-colors hover:bg-surface-subtle"
    >
      <Dot tone={tone} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-fg">
          <b className="font-medium">{deployment.appName}</b> {verb} <span className="font-mono text-xs text-muted-fg">#{deployment.number}</span>
        </p>
        <p className="text-xs text-muted-fg">{formatRelativeTime(deployment.finishedAt ?? deployment.createdAt)}</p>
      </div>
    </Link>
  );
}

export function ActivityPanel({ active = [] }) {
  const { api } = useServer();
  const [finished, setFinished] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const activeCountRef = useRef(active.length);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await api.deployments.list({ limit: 10 });
        if (!cancelled) {
          setFinished(data.deployments.filter((d) => d.status !== 'running' && d.status !== 'queued').slice(0, 3));
        }
      } catch {
        // leave previous list on error
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }
    if (active.length !== activeCountRef.current || finished.length === 0) {
      load();
    }
    activeCountRef.current = active.length;
    const timer = setInterval(load, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.length]);

  return (
    <div className="card rounded-lg p-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-fg">Recent activity</h2>
        {active.length > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-info-bg px-2.5 py-0.5 text-xs font-medium text-info-fg">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-info-fg" />
            {active.length} active
          </span>
        ) : null}
      </div>

      {active.length > 0 ? (
        <div className="divide-y divide-divider">
          {active.map((d) => (
            <LiveDeployRow key={d.id} deployment={d} />
          ))}
        </div>
      ) : null}

      {finished.length > 0 ? (
        <div>{finished.map((d) => <FinishedRow key={d.id} deployment={d} />)}</div>
      ) : active.length === 0 && !loaded ? (
        <SkeletonRows rows={3} />
      ) : active.length === 0 ? (
        <EmptyState icon={Rocket} title="No activity yet" description="Deployments will show up here as they happen." />
      ) : null}
    </div>
  );
}
