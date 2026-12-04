import { Link, NavLink } from 'react-router-dom';
import { useOptionalServer } from '../../context/ServerContext.jsx';
import { useServers } from '../../context/ServersContext.jsx';
import { StatusPill, statusTone } from '../ui/StatusPill.jsx';
import { ServerSwitcher } from './ServerSwitcher.jsx';
import { AccountMenu } from './AccountMenu.jsx';

const SERVER_TABS = [
  { path: '/', label: 'Apps', end: true },
  { path: '/deployments', label: 'Deployments', dot: true },
  { path: '/ports', label: 'Ports & routes' },
  { path: '/analytics', label: 'Analytics' },
  { path: '/server', label: 'Resources' },
  { path: '/settings', label: 'Server settings' },
];

const ACCOUNT_TABS = [
  { path: '/dashboard', label: 'Servers', end: true },
  { path: '/settings', label: 'Settings' },
];

function tabClass({ isActive }) {
  return [
    'relative flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
    isActive
      ? 'border-[var(--accent)] text-[var(--text)]'
      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]',
  ].join(' ');
}

function ServerStatus() {
  const ctx = useOptionalServer();
  const { servers } = useServers();
  if (!ctx) return null;
  const status = (servers ?? []).find((s) => s.id === ctx.server.id)?.status ?? ctx.server.status;
  if (!status) return null;
  if (status === 'unauthorized') return <StatusPill tone="warning" className="hidden shrink-0 sm:inline-flex">secret rejected</StatusPill>;
  const tone = status === 'online' ? 'success' : status === 'offline' ? 'danger' : statusTone(status).tone;
  return <StatusPill tone={tone} className="hidden shrink-0 sm:inline-flex">{status}</StatusPill>;
}

export function Header({ deploying = false }) {
  const ctx = useOptionalServer();
  const tabs = ctx ? SERVER_TABS : ACCOUNT_TABS;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="flex h-14 items-center gap-2 px-4 sm:px-6">
        <Link to="/dashboard" aria-label="Deploy Maintainer, go to dashboard" className="flex shrink-0 items-center gap-2 text-sm font-semibold text-[var(--text)]">
          <span aria-hidden="true" className="h-6 w-6 rounded-md bg-[var(--accent)]" />
          <span className="hidden sm:inline">Deploy Maintainer</span>
        </Link>
        {ctx ? (
          <>
            <span aria-hidden="true" className="shrink-0 text-[var(--text-muted)]">/</span>
            <ServerSwitcher />
            <ServerStatus />
          </>
        ) : null}
        <div className="ml-auto pl-2">
          <AccountMenu />
        </div>
      </div>
      <nav aria-label="Primary" className="no-scrollbar flex overflow-x-auto px-2 sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((t) => (
          <NavLink key={t.path} to={ctx ? ctx.serverPath(t.path) : t.path} end={t.end} className={tabClass}>
            {t.label}
            {t.dot && deploying ? <span aria-label="Deploy in progress" className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--info-fg)]" /> : null}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
