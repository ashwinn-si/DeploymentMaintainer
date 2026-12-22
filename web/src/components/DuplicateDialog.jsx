import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Modal } from './ui/Modal.jsx';
import { Button } from './ui/Button.jsx';
import { Input } from './ui/Input.jsx';
import { Toggle } from './ui/Toggle.jsx';
import { BranchPicker } from './BranchPicker.jsx';
import { NodeVersionPicker } from './NodeVersionPicker.jsx';
import { displayRootDir } from './RootDirPicker.jsx';
import { ApiError } from '../api.js';
import { useServer } from '../context/ServerContext.jsx';

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

export function DuplicateDialog({ open, onClose, app }) {
  const navigate = useNavigate();
  const { api, serverPath } = useServer();
  const [name, setName] = useState('');
  const [branch, setBranch] = useState('');
  const [port, setPort] = useState('');
  const [nodeVersion, setNodeVersion] = useState('');
  const [copyEnv, setCopyEnv] = useState(true);
  const [deployNow, setDeployNow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && app) {
      setName(`${app.name}-copy`);
      setBranch(app.branch);
      setPort('');
      setNodeVersion(app.nodeVersion);
      setCopyEnv(true);
      setDeployNow(false);
      setError(null);
    }
  }, [open, app]);

  if (!app) return null;
  const isStatic = app.kind === 'static';
  const pasted = app.source === 'paste';

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      const { app: created, deployment } = await api.apps.duplicate(app.id, {
        name: slugify(name),
        branch: pasted ? undefined : branch,
        port: !isStatic && port ? Number(port) : undefined,
        nodeVersion,
        copyEnv,
        deploy: deployNow,
      });
      onClose();
      toast.success(`${created.name} created`);
      navigate(serverPath(deployNow && deployment ? `/deployments/${deployment.id}` : `/apps/${created.id}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to duplicate app');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Duplicate ${app.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading} disabled={!slugify(name) || !branch}>
            Create{deployNow ? ' & Deploy' : ''}
          </Button>
        </>
      }
    >
      <Input label="New app name" value={name} onChange={(e) => setName(e.target.value)} hint={slugify(name) ? `Slug: ${slugify(name)}` : undefined} />
      {pasted ? (
        <p className="text-xs text-[var(--text-muted)]">The copy starts with the files last saved for {app.name}.</p>
      ) : (
      <>
      <BranchPicker repoFullName={app.repoFullName} value={branch} onChange={setBranch} />
      <div className="space-y-1.5">
        <span className="text-[13px] font-medium text-[var(--text-muted)]">Root directory</span>
        <div className="card-subtle flex min-h-[44px] items-center rounded-md px-3.5 sm:px-4">
          <span className="truncate font-mono text-sm text-[var(--text)]">{displayRootDir(app.rootDir)}</span>
        </div>
        <p className="text-xs text-[var(--text-muted)]">The copy keeps the same root directory. Change it from the app's Overview.</p>
      </div>
      </>
      )}
      {isStatic ? null : (
        <>
          <Input label="Port" type="number" value={port} onChange={(e) => setPort(e.target.value)} placeholder="Auto-assigned" />
          <NodeVersionPicker repoFullName={app.repoFullName} branch={branch} rootDir={app.rootDir ?? ''} value={nodeVersion} onChange={setNodeVersion} />
        </>
      )}
      {pasted ? null : <Toggle checked={copyEnv} onChange={setCopyEnv} label="Copy environment variables" />}
      <Toggle checked={deployNow} onChange={setDeployNow} label="Deploy immediately" />
      {error ? <p className="text-sm text-[var(--danger-fg)]">{error}</p> : null}
    </Modal>
  );
}
