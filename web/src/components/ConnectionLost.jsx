import { WifiOff, RefreshCw } from 'lucide-react';
import { Logo } from './ui/Logo.jsx';
import { Button } from './ui/Button.jsx';

// Shown when the dashboard's own backend can't be reached, as opposed to the user being signed out.
export function ConnectionLost({ onRetry, retrying = false, message }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4 py-10">
      <div className="card w-full max-w-[400px] rounded-lg p-8 text-center">
        <Logo className="mx-auto mb-4 h-10 w-10" />
        <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--warning-bg)] text-[var(--warning-fg)]">
          <WifiOff className="h-4 w-4" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text)]">Can&apos;t reach the server</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          {message ?? 'The dashboard backend isn\'t responding. Make sure it is running, then try again.'}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Button type="button" onClick={onRetry} disabled={retrying}>
            <RefreshCw className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`} /> {retrying ? 'Trying…' : 'Try again'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => window.location.assign('/about')}>
            About the project
          </Button>
        </div>
      </div>
    </div>
  );
}
