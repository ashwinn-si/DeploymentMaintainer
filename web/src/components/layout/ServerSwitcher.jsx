import { useNavigate } from 'react-router-dom';
import { Check, ChevronDown, Layers } from 'lucide-react';
import { useOptionalServer } from '../../context/ServerContext.jsx';
import { useServers } from '../../context/ServersContext.jsx';
import { useDropdown, menuItemClass } from './Menu.jsx';

const DOT = {
  online: 'bg-[var(--success-fg)]',
  unauthorized: 'bg-[var(--warning-fg)]',
  offline: 'bg-[var(--danger-fg)]',
};

export function ServerSwitcher() {
  const navigate = useNavigate();
  const ctx = useOptionalServer();
  const { servers } = useServers();
  const { open, setOpen, ref, buttonRef } = useDropdown();

  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-w-0 max-w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-subtle)]"
      >
        <span className="truncate">{ctx?.server.name ?? 'Select server'}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
      </button>
      {open ? (
        <div role="menu" aria-label="Switch server" className="overlay absolute left-0 top-full z-40 mt-1 w-64 max-w-[calc(100vw-2rem)] rounded-lg p-1">
          {servers === null ? <p className="px-2.5 py-2 text-sm text-[var(--text-muted)]">Loading servers…</p> : null}
          {(servers ?? []).map((s) => (
            <button key={s.id} type="button" role="menuitem" onClick={() => go(s.id === ctx?.server.id ? ctx.serverPath('/') : `/s/${s.id}`)} className={menuItemClass}>
              <span className={['h-2 w-2 shrink-0 rounded-full', DOT[s.status] ?? 'bg-[var(--text-muted)]'].join(' ')} />
              <span className="min-w-0 flex-1 truncate">{s.name}</span>
              {s.id === ctx?.server.id ? <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" /> : null}
            </button>
          ))}
          <div className="my-1 h-px bg-[var(--divider)]" />
          <button type="button" role="menuitem" onClick={() => go('/dashboard')} className={menuItemClass}>
            <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            All servers
          </button>
        </div>
      ) : null}
    </div>
  );
}
