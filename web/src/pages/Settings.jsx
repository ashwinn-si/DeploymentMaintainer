import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Settings as SettingsIcon, KeyRound, Palette, Sun, Moon, Info, LogOut, ChevronRight } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { IconTile } from '../components/ui/IconTile.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { accountApi, ApiError } from '../api.js';

function PasswordCard() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const mismatch = confirmPassword.length > 0 && confirmPassword !== newPassword;
  const canSubmit = currentPassword && newPassword.length >= 12 && newPassword === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await accountApi.changePassword({ currentPassword, newPassword });
      toast.success('Password changed — you stay signed in on this device.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card rounded-lg p-5">
      <div className="mb-4 flex items-center gap-3">
        <IconTile tone="orange" icon={KeyRound} />
        <div>
          <h2 className="text-base font-semibold text-[var(--text)]">Change password</h2>
          <p className="text-[13px] text-[var(--text-muted)]">Signs out your other devices.</p>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Current password"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        <Input
          label="New password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          hint="At least 12 characters"
          autoComplete="new-password"
          required
        />
        <Input
          label="Confirm new password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={mismatch ? "Passwords don't match" : undefined}
          autoComplete="new-password"
          required
        />
        {error ? <p className="text-sm text-[var(--danger-fg)]">{error}</p> : null}
        <div className="flex justify-end">
          <Button type="submit" size="sm" loading={loading} disabled={!canSubmit}>
            Change password
          </Button>
        </div>
      </form>
    </section>
  );
}

const THEMES = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

function AppearanceCard() {
  const { theme, setTheme } = useTheme();
  return (
    <section className="card rounded-lg p-5">
      <div className="mb-4 flex items-center gap-3">
        <IconTile tone="orange" icon={Palette} />
        <div>
          <h2 className="text-base font-semibold text-[var(--text)]">Appearance</h2>
          <p className="text-[13px] text-[var(--text-muted)]">Saved on this device.</p>
        </div>
      </div>
      <div className="inline-flex gap-0.5 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] p-0.5" role="radiogroup" aria-label="Theme">
        {THEMES.map(({ value, label, icon: Icon }) => {
          const active = theme === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(value)}
              className={[
                'flex min-h-8 items-center justify-center gap-2 rounded-[5px] border px-4 text-[13px] font-medium ui-transition',
                active
                  ? 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]',
              ].join(' ')}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function RowLink({ icon: Icon, title, desc, to, onClick, danger = false }) {
  const className = [
    'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left ui-transition',
    danger ? 'hover:bg-[var(--danger-bg)]' : 'hover:bg-[var(--surface-subtle)]',
  ].join(' ');
  const body = (
    <>
      <Icon className={['h-4.5 w-4.5 shrink-0', danger ? 'text-[var(--danger-fg)]' : 'text-[var(--text-muted)]'].join(' ')} />
      <span className="min-w-0 flex-1">
        <span className={['block text-sm font-medium', danger ? 'text-[var(--danger-fg)]' : 'text-[var(--text)]'].join(' ')}>{title}</span>
        <span className="block truncate text-xs text-[var(--text-muted)]">{desc}</span>
      </span>
      {to ? <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" /> : null}
    </>
  );
  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {body}
    </button>
  );
}

export function Settings() {
  const { logout } = useAuth();
  return (
    <div className="space-y-6">
      <PageHeader icon={SettingsIcon} eyebrow="Dashboard" title="Settings">
        Theme, your login and more.
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          <AppearanceCard />
          <div className="card rounded-lg p-2">
            <RowLink icon={Info} title="About" desc="The project, GitHub, developer" to="/about" />
            <RowLink icon={LogOut} title="Log out" desc="Sign out of this device" onClick={logout} danger />
          </div>
        </div>
        <PasswordCard />
      </div>
    </div>
  );
}
