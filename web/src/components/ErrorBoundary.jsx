import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Logo } from './ui/Logo.jsx';
import { Button } from './ui/Button.jsx';

// Last line of defence: a render error in one page shows this card instead of a blank screen.
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('UI crashed:', error, info?.componentStack);
  }

  componentDidUpdate(prevProps) {
    // Navigating away clears the error so the rest of the app stays usable.
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4 py-10">
        <div className="card w-full max-w-[400px] rounded-lg p-8 text-center">
          <Logo className="mx-auto mb-4 h-10 w-10" />
          <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--danger-bg)] text-[var(--danger-fg)]">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)]">Something went wrong</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            This page hit an unexpected error. Your data is safe. Reload to try again.
          </p>
          <pre className="custom-scrollbar mt-4 max-h-24 overflow-auto rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-left font-mono text-xs text-[var(--text-secondary)]">
            {String(this.state.error?.message ?? this.state.error)}
          </pre>
          <div className="mt-6 flex flex-col gap-2">
            <Button type="button" onClick={() => window.location.reload()}>
              <RefreshCw className="h-4 w-4" /> Reload page
            </Button>
            <Button type="button" variant="ghost" onClick={() => window.location.assign('/')}>
              Go home
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
