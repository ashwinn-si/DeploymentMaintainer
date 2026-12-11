import { useEffect, useRef, useState } from 'react';
import { Logo } from '../ui/Logo.jsx';
import { Rocket, CheckCircle2, Undo2 } from 'lucide-react';
import { Spinner } from '../ui/Spinner.jsx';
import { StatusPill } from '../ui/StatusPill.jsx';
import { IconTile } from '../ui/IconTile.jsx';
import { DEPLOY_LOG, LOG_TONE, LOG_PREFIX } from './logScript.js';

const TABS = ['Apps', 'Deployments', 'Ports', 'Resources'];

const APPS = [
  { name: 'shop-api', url: '/shop-api', status: 'online', when: '2h ago', tone: 'orange' },
  { name: 'marketing-site', url: '/marketing', status: 'online', when: '1d ago', tone: 'indigo' },
];

// A miniature of the real dashboard: click Deploy on a row to replay a deploy log.
export function HeroMock() {
  const [lines, setLines] = useState([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef(null);
  const logRef = useRef(null);

  useEffect(() => () => clearInterval(timer.current), []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [lines]);

  const deploy = () => {
    if (running) return;
    clearInterval(timer.current);
    setLines([]);
    setDone(false);
    setRunning(true);
    let i = 0;
    timer.current = setInterval(() => {
      const next = DEPLOY_LOG[i];
      i += 1;
      setLines((prev) => [...prev, next]);
      if (i >= DEPLOY_LOG.length) {
        clearInterval(timer.current);
        setRunning(false);
        setDone(true);
      }
    }, 420);
  };

  // Autoplay once so the mock isn't static on first view.
  useEffect(() => {
    const t = setTimeout(deploy, 1400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-overlay)]">
        <div className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="flex items-center gap-2 px-3 py-2.5">
            <Logo decorative className="h-5 w-5" />
            <span className="hidden text-[11px] font-semibold sm:inline">Deploy Maintainer</span>
            <span className="text-[var(--border-strong)]">/</span>
            <span className="text-[11px] font-medium">prod-ec2</span>
            <StatusPill tone="success">online</StatusPill>
            <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[10px] font-semibold text-[var(--accent)]">AS</span>
          </div>
          <div className="flex gap-1 overflow-hidden px-2">
            {TABS.map((t, i) => (
              <span
                key={t}
                className={`border-b-2 px-2 py-2 text-[11px] ${i === 0 ? 'border-[var(--accent)] font-medium text-[var(--text)]' : 'border-transparent text-[var(--text-muted)]'}`}
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-3 bg-[var(--bg)] p-3 sm:p-4">
          <div>
            <p className="text-base font-semibold tracking-tight">Apps</p>
            <p className="text-[11px] text-[var(--text-muted)]">Every GitHub repo deployed on this server.</p>
          </div>

          <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            <div className="grid grid-cols-[1.6fr_1fr_64px] gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[10px] text-[var(--text-muted)]">
              <span>Name</span>
              <span>Status</span>
              <span />
            </div>
            {APPS.map(({ name, url, status, when, tone }, idx) => {
              const deploying = idx === 0 && running;
              return (
                <div key={name} className="grid grid-cols-[1.6fr_1fr_64px] items-center gap-2 border-b border-[var(--divider)] px-3 py-2.5 last:border-b-0">
                  <div className="flex min-w-0 items-center gap-2">
                    <IconTile tone={tone} size={26}>{name[0]}</IconTile>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium">{name}</p>
                      <p className="truncate font-mono text-[10px] text-[var(--text-muted)]">{url}</p>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <StatusPill tone={deploying ? 'info' : 'success'} pulse={deploying}>{deploying ? 'deploying' : status}</StatusPill>
                    <p className="mt-0.5 text-[9px] text-[var(--text-muted)]">{deploying ? 'just now' : when}</p>
                  </div>
                  {idx === 0 ? (
                    <button
                      type="button"
                      onClick={deploy}
                      disabled={running}
                      className="flex h-7 items-center justify-center gap-1 rounded-md bg-[var(--accent)] px-2 text-[10px] font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-70"
                    >
                      {running ? <Spinner size="sm" /> : <Rocket className="h-3 w-3" />}
                      {running ? 'Deploying' : 'Deploy'}
                    </button>
                  ) : (
                    <span className="flex h-7 items-center justify-center rounded-md border border-[var(--border)] text-[10px] font-medium text-[var(--text-secondary)]">Deploy</span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5">
            <p className="mb-1.5 text-[10px] font-medium text-[var(--text-muted)]">Live deploy log</p>
            <div ref={logRef} className="custom-scrollbar h-[120px] space-y-0.5 overflow-y-auto font-mono text-[10px] leading-relaxed">
              {lines.length === 0 ? <p className="text-[var(--text-muted)]">Waiting for a deploy…</p> : null}
              {lines.map((line, i) => (
                <p key={i} className={`animate-row-in ${LOG_TONE[line.kind]}`}>
                  <span className="mr-1.5 opacity-70">{LOG_PREFIX[line.kind]}</span>
                  {line.text}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div
        className={`animate-sway absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs shadow-[var(--shadow-overlay)] transition-all duration-500 sm:flex ${
          done ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        <CheckCircle2 className="h-5 w-5 text-[var(--success-fg)]" />
        <div>
          <p className="font-semibold">Deploy succeeded</p>
          <p className="text-[var(--text-muted)]">shop-api · 24s</p>
        </div>
      </div>
      <div
        className="animate-sway absolute -right-3 -top-4 hidden items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs shadow-[var(--shadow-overlay)] md:flex"
        style={{ animationDelay: '0.5s' }}
      >
        <Undo2 className="h-5 w-5 text-[var(--accent)]" />
        <div>
          <p className="font-semibold">One-click rollback</p>
          <p className="text-[var(--text-muted)]">to any past deploy</p>
        </div>
      </div>
    </div>
  );
}
