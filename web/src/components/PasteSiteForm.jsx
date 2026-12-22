import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from './ui/Button.jsx';
import { FormSection } from './ui/FormSection.jsx';
import { Input } from './ui/Input.jsx';
import { SiteWorkspace } from './SiteWorkspace.jsx';
import { useServer } from '../context/ServerContext.jsx';
import { publicUrl } from '../lib/format.js';
import { prepareSite, saveErrorMessage, withSlots } from '../lib/siteFiles.js';
import { slugify } from '../lib/slug.js';

const pageOf = (files) => files.find((f) => f.path === 'index.html').content;

function titleOf(html) {
  return new DOMParser().parseFromString(html, 'text/html').title;
}

// New app without a repository: the pasted or uploaded files are the whole site.
export function PasteSiteForm() {
  const navigate = useNavigate();
  const { api, server, serverPath } = useServer();
  const [files, setFiles] = useState(() => withSlots([]));
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(null);

  const slug = slugify(name);
  const canSubmit = Boolean(slug && pageOf(files).trim());

  const changeFiles = (next) => {
    setFiles(next);
    if (!nameTouched && pageOf(next) !== pageOf(files)) setName(slugify(titleOf(pageOf(next))));
  };

  const submit = async (deploy) => {
    setSubmitting(deploy ? 'deploy' : 'create');
    const site = prepareSite(files, slug).files;
    setError(null);
    try {
      const { app, deployment, deployError } = await api.apps.create({ source: 'paste', name: slug, files: site, deploy });
      if (deployError) toast.error(`${app.name} created, but the deploy did not start: ${deployError}`);
      else toast.success(`${app.name} created${deploy ? ' — deploying' : ''}`);
      navigate(serverPath(deployment ? `/deployments/${deployment.id}` : `/apps/${app.id}`));
    } catch (err) {
      setError(saveErrorMessage(err, site, 'Failed to create app'));
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <>
      <FormSection step={1} title="Files" description="Paste the output from Claude or anywhere else, or upload files or a whole folder. One HTML file is enough.">
        <SiteWorkspace files={files} onChange={changeFiles} title={slug} />
      </FormSection>

      <FormSection step={2} title="Name" description="The name becomes the site's own folder on the server and its URL path.">
        <Input
          label="App name"
          value={name}
          onChange={(e) => {
            setNameTouched(true);
            setName(e.target.value);
          }}
          hint={slug ? `Will be served at ${publicUrl(server?.url, `/${slug}`) ?? `/${slug}`}` : 'Taken from the page title when it has one.'}
        />
      </FormSection>

      {error ? <p className="text-sm text-[var(--danger-fg)]">{error}</p> : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button variant="ghost" disabled={!canSubmit || Boolean(submitting)} loading={submitting === 'create'} onClick={() => submit(false)}>
          Create
        </Button>
        <Button disabled={!canSubmit || Boolean(submitting)} loading={submitting === 'deploy'} onClick={() => submit(true)}>
          Create &amp; Deploy
        </Button>
      </div>
    </>
  );
}
