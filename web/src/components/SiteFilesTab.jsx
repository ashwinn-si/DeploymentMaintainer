import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Rocket } from 'lucide-react';
import { Button } from './ui/Button.jsx';
import { Loader } from './ui/Loader.jsx';
import { SiteWorkspace } from './SiteWorkspace.jsx';
import { ApiError } from '../api.js';
import { useServer } from '../context/ServerContext.jsx';
import { formatRelativeTime } from '../lib/format.js';
import { prepareSite, saveErrorMessage, withSlots, withoutBlankSlots } from '../lib/siteFiles.js';

const fingerprint = (files) => JSON.stringify(withoutBlankSlots(files).map((f) => [f.path, f.encoding, f.content]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));

// Files tab of a pasted or uploaded site: change the content next to its preview, then save it or save and deploy in one go.
export function SiteFilesTab({ app }) {
  const navigate = useNavigate();
  const { api, serverPath } = useServer();
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);

  const load = useCallback(() => {
    setLoadError(null);
    api.apps
      .files(app.id)
      .then(({ version }) => {
        setSaved(version);
        setDraft(withSlots(version.files));
      })
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : 'Could not load the files.'));
  }, [api, app.id]);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(() => Boolean(draft) && fingerprint(draft) !== fingerprint(saved.files), [draft, saved]);

  if (loadError) {
    return (
      <div className="flex items-center gap-3">
        <p className="text-sm text-[var(--danger-fg)]">{loadError}</p>
        <Button size="sm" variant="ghost" onClick={load}>Retry</Button>
      </div>
    );
  }
  if (!draft) return <Loader size="sm" label="Loading files…" />;

  const hasPage = Boolean(draft.find((f) => f.path === 'index.html').content.trim());
  const live = saved.sha === app.currentCommitSha;

  const save = async (deploy) => {
    setBusy(deploy ? 'deploy' : 'save');
    const site = prepareSite(draft, app.name).files;
    setError(null);
    try {
      const { version, deployment, deployError } = await api.apps.updateFiles(app.id, { files: site, deploy });
      setSaved(version);
      setDraft(withSlots(version.files));
      if (deployError) toast.error(`Saved, but the deploy did not start: ${deployError}`);
      else toast.success(deploy ? 'Saved — deploying' : 'Saved — deploy to publish it');
      if (deployment) navigate(serverPath(`/deployments/${deployment.id}`));
    } catch (err) {
      setError(saveErrorMessage(err, site, 'Could not save the files'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <SiteWorkspace files={draft} onChange={setDraft} title={app.name} error={error} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--text-muted)]">
          {dirty ? 'Unsaved changes' : `Saved ${formatRelativeTime(saved.savedAt)} · ${live ? 'this version is live' : 'not live yet'}`}
        </p>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" disabled={!dirty || !hasPage || Boolean(busy)} loading={busy === 'save'} onClick={() => save(false)}>
            Save
          </Button>
          <Button size="sm" disabled={!hasPage || Boolean(busy) || Boolean(app.activeDeploymentId)} loading={busy === 'deploy'} onClick={() => save(true)}>
            <Rocket className="h-4 w-4" />
            Save &amp; Deploy
          </Button>
        </div>
      </div>
    </div>
  );
}
