import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Modal } from './ui/Modal.jsx';
import { Button } from './ui/Button.jsx';
import { BranchPicker } from './BranchPicker.jsx';
import { ApiError } from '../api.js';
import { useServer } from '../context/ServerContext.jsx';

const MODES = [
  { value: 'update', label: 'Update', description: 'Fetch the latest commit and reset in place. Fast — reuses the existing folder.' },
  { value: 'fresh', label: 'Fresh', description: 'Delete the app folder and re-clone from scratch, then run every step.' },
];

export function DeployDialog({ open, onClose, app }) {
  const navigate = useNavigate();
  const { api, serverPath } = useServer();
  const [branch, setBranch] = useState(app?.branch ?? '');
  const [mode, setMode] = useState('update');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [force, setForce] = useState(false);

  useEffect(() => {
    if (open) {
      setBranch(app?.branch ?? '');
      setMode('update');
      setForce(false);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, app?.id]);

  if (!app) return null;

  const pasted = app.source === 'paste';
  const enabledSteps = app.steps?.filter((s) => s.enabled) ?? [];

  const handleDeploy = async () => {
    setLoading(true);
    setError(null);
    try {
      const { deployment } = await api.apps.deploy(app.id, { branch, mode, force });
      onClose();
      toast.success(`Deploy started for ${app.name}`);
      navigate(serverPath(`/deployments/${deployment.id}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to start deployment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Deploy ${app.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleDeploy} loading={loading} disabled={!branch}>
            Deploy
          </Button>
        </>
      }
    >
      {pasted ? (
        <p className="text-sm text-[var(--text-secondary)]">Publishes the files last saved in the Files tab.</p>
      ) : (
        <>
      <BranchPicker repoFullName={app.repoFullName} value={branch} onChange={setBranch} />

      <div className="space-y-2">
        <span className="text-[13px] font-medium text-[var(--text-muted)]">Mode</span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMode(m.value)}
              className={[
                'rounded-md border p-3 text-left transition-colors',
                mode === m.value
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border)] hover:bg-[var(--surface-subtle)]',
              ].join(' ')}
            >
              <p className="text-sm font-medium text-[var(--text)]">{m.label}</p>
              <p className="text-xs text-[var(--text-muted)]">{m.description}</p>
            </button>
          ))}
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border)] p-3">
        <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
        <span>
          <span className="block text-sm font-medium text-[var(--text)]">Force deploy</span>
          <span className="block text-xs text-[var(--text-muted)]">
            If an install, build, custom or health-check step fails, log it and keep going instead of stopping. The app may start broken.
          </span>
        </span>
      </label>
        </>
      )}

      {enabledSteps.length ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[var(--text-muted)]">Steps that will run</span>
            <Link to={serverPath(`/apps/${app.id}?tab=steps`)} onClick={onClose} className="text-xs font-medium text-[var(--accent)] hover:underline">
              Edit steps
            </Link>
          </div>
          <ol className="space-y-1 text-sm text-[var(--text-secondary)]">
            {enabledSteps.map((s, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="text-[var(--text-muted)]">{i + 1}.</span>
                {s.config?.label || s.type}
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {error ? <p className="text-sm text-[var(--danger-fg)]">{error}</p> : null}
    </Modal>
  );
}
