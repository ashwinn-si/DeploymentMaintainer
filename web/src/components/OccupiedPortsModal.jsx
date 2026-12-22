import { useEffect, useState } from 'react';
import { Plug, Check, AlertCircle } from 'lucide-react';
import { Modal } from './ui/Modal.jsx';
import { StatusPill } from './ui/StatusPill.jsx';
import { Button } from './ui/Button.jsx';
import { Loader } from './ui/Loader.jsx';
import { useServer } from '../context/ServerContext.jsx';
import { sourceLabel } from '../lib/format.js';

const COMMON_PORTS = [3000, 3001, 3002, 3003, 3004, 3005, 4000, 4001, 5000, 5001, 8000, 8080, 8888, 9000];

export function OccupiedPortsModal({ open, onClose, onSelectPort, currentPort }) {
  const { api } = useServer();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    api.ports
      .list()
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Failed to fetch ports');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, api]);

  // /ports returns { dashboard: { port }, rows }; the dashboard's own port is occupied too.
  const occupiedPorts = [
    ...(data?.dashboard?.port ? [{ port: data.dashboard.port, appName: 'Deployment Maintainer', conflict: null }] : []),
    ...(data?.rows ?? []).filter((r) => r.port != null),
  ];
  const occupiedNumbers = new Set(occupiedPorts.map((p) => Number(p.port)));
  const suggestedAvailable = COMMON_PORTS.filter((p) => !occupiedNumbers.has(p)).slice(0, 8);

  return (
    <Modal open={open} onClose={onClose} title="Port Allocation" size="lg">
      <div className="space-y-5">
        <p className="text-xs text-[var(--text-muted)]">
          Below are all ports currently bound or routed on this server. Select an available port to automatically fill it in your configuration.
        </p>

        {loading ? (
          <Loader size="sm" label="Loading occupied ports…" />
        ) : error ? (
          <div className="flex items-center gap-2 rounded-md bg-[var(--danger-bg)] p-3 text-sm text-[var(--danger-fg)] border border-[var(--danger-fg)]/30">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <>
            {/* Suggested Available Ports */}
            {suggestedAvailable.length > 0 ? (
              <div className="space-y-2 rounded-lg border border-[var(--success-fg)]/30 bg-[var(--success-bg)] p-3.5">
                <span className="text-[13px] font-medium text-[var(--success-fg)]">
                  Recommended Available Ports
                </span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {suggestedAvailable.map((p) => {
                    const selected = String(currentPort) === String(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          onSelectPort?.(p);
                          onClose?.();
                        }}
                        className={[
                          'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition-all',
                          selected
                            ? 'bg-[var(--success-fg)] text-white'
                            : 'card-subtle text-[var(--success-fg)] border border-[var(--success-fg)]/30 hover:bg-[var(--success-bg)]',
                        ].join(' ')}
                      >
                        {selected ? <Check className="h-3.5 w-3.5" /> : null}
                        Port {p}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Occupied Ports Table / List */}
            <div className="space-y-2">
              <span className="text-[13px] font-medium text-[var(--text-muted)]">
                Occupied Ports ({occupiedPorts.length})
              </span>

              {occupiedPorts.length === 0 ? (
                <div className="rounded-lg border border-[var(--border)] p-4 text-center text-sm text-[var(--text-muted)]">
                  No ports currently occupied.
                </div>
              ) : (
                <div className="custom-scrollbar max-h-64 space-y-2 overflow-y-auto pr-1">
                  {occupiedPorts.map((row) => {
                    const isCurrent = String(currentPort) === String(row.port);
                    return (
                      <div
                        key={row.port}
                        className={[
                          'flex items-center justify-between gap-3 rounded-md border p-3 text-sm transition-colors',
                          row.conflict
                            ? 'border-[var(--danger-fg)]/30 bg-[var(--danger-bg)]'
                            : isCurrent
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border)] bg-[var(--surface-subtle)]',
                        ].join(' ')}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded-md bg-[var(--neutral-bg)] font-mono font-semibold text-[var(--text)]">
                            {row.port}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-semibold text-[var(--text)]">{row.appName}</span>
                              {row.conflict ? <StatusPill tone="danger">conflict</StatusPill> : null}
                            </div>
                            <p className="truncate text-xs text-[var(--text-muted)]">
                              {sourceLabel(row)} {row.path ? `· ${row.path}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <StatusPill tone={row.pm2Status === 'online' ? 'success' : row.pm2Status === 'errored' ? 'danger' : 'warning'}>
                            {row.pm2Status || 'occupied'}
                          </StatusPill>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-xs"
                            onClick={() => {
                              onSelectPort?.(row.port);
                              onClose?.();
                            }}
                          >
                            Use {row.port}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
