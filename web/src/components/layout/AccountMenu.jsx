import { useNavigate } from 'react-router-dom';
import { Layers, LogOut, Moon, Settings, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useDropdown, menuItemClass } from './Menu.jsx';

function initialsOf(user) {
  const src = (user?.name || user?.email || '').trim();
  if (!src) return '?';
  const base = src.includes('@') ? src.split('@')[0] : src;
  const parts = base.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : base.slice(0, 2);
  return letters.toUpperCase();
}

export function AccountMenu() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { open, setOpen, ref, buttonRef } = useDropdown();

  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/login');
  };

  const themeBtn = (value, Icon, label) => (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={theme === value}
      onClick={() => setTheme(value)}
      className={[
        'flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
        theme === value ? 'bg-[var(--surface)] text-[var(--text)] shadow-[0_0_0_1px_var(--border)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]',
      ].join(' ')}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)] transition-opacity hover:opacity-80"
      >
        {initialsOf(user)}
      </button>
      {open ? (
        <div role="menu" aria-label="Account" className="overlay absolute right-0 top-full z-40 mt-1 w-56 rounded-lg p-1">
          {user?.email ? <p className="truncate px-2.5 py-2 text-xs text-[var(--text-muted)]">{user.email}</p> : null}
          <button type="button" role="menuitem" onClick={() => go('/settings')} className={menuItemClass}>
            <Settings className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            Settings
          </button>
          <button type="button" role="menuitem" onClick={() => go('/dashboard')} className={menuItemClass}>
            <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            All servers
          </button>
          <div className="my-1 h-px bg-[var(--divider)]" />
          <div className="px-1 py-1">
            <p className="px-1.5 pb-1 text-xs text-[var(--text-muted)]">Theme</p>
            <div role="group" aria-label="Theme" className="flex gap-1 rounded-md bg-[var(--surface-subtle)] p-0.5">
              {themeBtn('light', Sun, 'Light')}
              {themeBtn('dark', Moon, 'Dark')}
            </div>
          </div>
          <div className="my-1 h-px bg-[var(--divider)]" />
          <button type="button" role="menuitem" onClick={handleLogout} className={menuItemClass}>
            <LogOut className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            Log out
          </button>
        </div>
      ) : null}
    </div>
  );
}
