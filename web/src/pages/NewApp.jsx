import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { PlusCircle, Plug, Server, FileCode2, Package, Sparkles, AlertTriangle, ClipboardPaste, GitBranch } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { FormSection } from '../components/ui/FormSection.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { RepoPicker } from '../components/RepoPicker.jsx';
import { BranchPicker } from '../components/BranchPicker.jsx';
import { RootDirPicker } from '../components/RootDirPicker.jsx';
import { NodeVersionPicker } from '../components/NodeVersionPicker.jsx';
import { EnvEditor } from '../components/EnvEditor.jsx';
import { StepsEditor } from '../components/StepsEditor.jsx';
import { OccupiedPortsModal } from '../components/OccupiedPortsModal.jsx';
import { PasteSiteForm } from '../components/PasteSiteForm.jsx';
import { ApiError } from '../api.js';
import { useServer } from '../context/ServerContext.jsx';
import { slugify } from '../lib/slug.js';

const PRESETS = [
  { value: 'node', icon: Server, title: 'Node server', text: 'Runs under PM2 on its own port; Nginx proxies to it.' },
  { value: 'typescript', icon: Server, title: 'TypeScript server', text: 'Compiled on deploy (npm run build), then run under PM2 on its own port.' },
  { value: 'frontend', icon: Package, title: 'Frontend app', text: 'Vite, React, Vue, Astro...: built on deploy, then served as static files. No process.' },
  { value: 'html', icon: FileCode2, title: 'Static HTML', text: 'HTML/CSS/JS served as-is by Nginx. No build, no process, no port.' },
];

function detectedPreset(detected) {
  if (detected?.type === 'node-server' && detected.language === 'typescript') return 'typescript';
  return { 'node-server': 'node', frontend: 'frontend', 'static-html': 'html' }[detected?.type] ?? null;
}

const DETECTED_TITLES = { 'node-server': 'Node.js server', typescript: 'TypeScript server', frontend: 'Frontend app', 'static-html': 'Static HTML site' };

function DetectionBanner({ detected, status, preset }) {
  if (status === 'loading') {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-[var(--info-fg)]/30 bg-[var(--info-bg)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <Spinner className="text-[var(--info-fg)]" />
        Looking at the repository to pick the right project type…
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-[var(--danger-fg)]/30 bg-[var(--danger-bg)] px-4 py-3 text-xs text-[var(--danger-fg)]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Could not auto-detect the project type, so none is pre-selected. Pick one below.</span>
      </div>
    );
  }
  if (!detected) return null;
  if (detected.type === 'unknown') {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-[var(--warning-fg)]/30 bg-[var(--warning-bg)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning-fg)]" />
        <span>Could not tell what this repository is ({detected.reasons?.[0]}). Pick a type below.</span>
      </div>
    );
  }
  const framework = detected.framework?.label ? ` (${detected.framework.label})` : '';
  return (
    <div className="space-y-1 rounded-lg border border-[var(--info-fg)]/30 bg-[var(--info-bg)] px-4 py-3 text-xs text-[var(--text-secondary)]">
      <p className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
        <Sparkles className="h-4 w-4 text-[var(--info-fg)]" />
        Detected: {DETECTED_TITLES[detectedPreset(detected) === 'typescript' ? 'typescript' : detected.type]}
        {framework}
      </p>
      {detected.reasons?.map((reason) => <p key={reason}>{reason}</p>)}
      {detectedPreset(detected) && detectedPreset(detected) !== preset ? (
        <p className="font-medium text-[var(--warning-fg)]">
          You picked a different type than detected. A frontend deployed as a Node server will crash with 502 errors, and a backend deployed as a frontend has no process to serve it.
        </p>
      ) : null}
      {detected.type === 'frontend' && detected.baseSupport === 'auto' ? (
        <p>It is served under its own path (<code>/&lt;name&gt;/</code>); the build is given that base path automatically. Your router must use the base URL too.</p>
      ) : null}
      {detected.type === 'frontend' && detected.baseSupport === 'manual' ? (
        <p>The base path cannot be set automatically for this build: {detected.baseHint}. The deploy log shows the values to use.</p>
      ) : null}
    </div>
  );
}

const SOURCES = [
  { value: 'github', icon: GitBranch, title: 'GitHub repository', text: 'Clone a repo and deploy one of its branches.' },
  { value: 'paste', icon: ClipboardPaste, title: 'Paste or upload', text: 'Paste HTML or upload a folder, preview it and publish it. No repo needed.' },
];

export function NewApp() {
  const [searchParams, setSearchParams] = useSearchParams();
  const source = searchParams.get('source') === 'paste' ? 'paste' : 'github';

  return (
    <div className="space-y-6">
      <PageHeader icon={PlusCircle} eyebrow="Deploy" title="New App">
        Deploy a GitHub repo, or paste or upload a site.
      </PageHeader>

      <div role="group" aria-label="Where the app comes from" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SOURCES.map(({ value, icon: Icon, title, text }) => (
          <button
            key={value}
            type="button"
            aria-pressed={source === value}
            onClick={() => setSearchParams(value === 'github' ? {} : { source: value }, { replace: true })}
            className={`flex items-start gap-3 rounded-lg border p-4 text-left transition ${
              source === value ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] hover:border-[var(--border-strong)]'
            }`}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
            <span>
              <span className="block text-sm font-medium text-[var(--text)]">{title}</span>
              <span className="block text-xs text-[var(--text-muted)]">{text}</span>
            </span>
          </button>
        ))}
      </div>

      {source === 'paste' ? <PasteSiteForm /> : <GithubAppForm />}
    </div>
  );
}

function GithubAppForm() {
  const navigate = useNavigate();
  const { api, serverPath } = useServer();
  // node = PM2 process; frontend = build then serve static files; html = serve files as-is.
  const [preset, setPreset] = useState('node');
  const [detected, setDetected] = useState(null);
  const [detectStatus, setDetectStatus] = useState('idle');
  const presetTouched = useRef(false);
  const [repoFullName, setRepoFullName] = useState('');
  const [branch, setBranch] = useState('');
  // Sub-folder of the repo the app lives in; '' = repo root.
  const [rootDir, setRootDir] = useState('');
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [port, setPort] = useState('');
  const [portTouched, setPortTouched] = useState(false);
  const [showPortsModal, setShowPortsModal] = useState(false);
  const [nodeVersion, setNodeVersion] = useState('');
  const [env, setEnv] = useState([{ key: 'NODE_ENV', value: 'production' }]);
  const [steps, setSteps] = useState([]);
  const [stepsTouched, setStepsTouched] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(null);
  const defaultsRequested = useRef(false);
  const kind = preset === 'node' || preset === 'typescript' ? 'node' : 'static';

  useEffect(() => {
    if (!nameTouched && repoFullName && branch) {
      const repoSlug = repoFullName.split('/')[1] ?? repoFullName;
      const folder = rootDir.split('/').pop();
      setName(slugify(folder ? `${repoSlug}-${folder}` : `${repoSlug}-${branch}`));
    }
  }, [repoFullName, branch, rootDir, nameTouched]);

  useEffect(() => {
    const slug = slugify(name);
    if (!slug) return;
    const timer = setTimeout(() => {
      api.apps
        .defaults(slug, kind, ['frontend', 'typescript'].includes(preset) ? preset : undefined)
        .then((data) => {
          if (!portTouched && data.port) setPort(String(data.port));
          if (!stepsTouched && data.steps) setSteps(data.steps);
          defaultsRequested.current = true;
        })
        .catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [api, name, kind, preset, portTouched, stepsTouched]);

  const slug = useMemo(() => slugify(name), [name]);
  const isStatic = kind === 'static';
  const needsNode = preset !== 'html';
  const canSubmit = Boolean(repoFullName && branch && slug && (!needsNode || nodeVersion));

  // The pipeline differs per type, so switching type discards edits and reloads that type's defaults.
  const choosePreset = (next, { fromUser = true } = {}) => {
    if (fromUser) presetTouched.current = true;
    if (next === preset) return;
    setPreset(next);
    setStepsTouched(false);
    setSteps([]);
    if (next !== 'node' && next !== 'typescript') setPort('');
    setPortTouched(false);
  };

  // Look at the repo as soon as a branch is picked, and pre-select the matching type unless the user already chose.
  useEffect(() => {
    setDetected(null);
    setDetectStatus('idle');
    if (!repoFullName || !branch) return undefined;
    setDetectStatus('loading');
    const [owner, repo] = repoFullName.split('/');
    let cancelled = false;
    api.repos
      .detectProject(owner, repo, branch, rootDir)
      .then((result) => {
        if (cancelled) return;
        setDetected(result);
        setDetectStatus('done');
        const mapped = detectedPreset(result);
        if (mapped && !presetTouched.current) choosePreset(mapped, { fromUser: false });
      })
      .catch(() => {
        if (!cancelled) setDetectStatus('error');
      });
    return () => {
      cancelled = true;
    };
    // choosePreset closes over state this effect must not re-run on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, repoFullName, branch, rootDir]);

  const envPort = env.find((e) => e.key === 'PORT' && e.value.trim())?.value.trim();

  const submit = async (deploy) => {
    setSubmitting(deploy ? 'deploy' : 'create');
    setFormError(null);
    setFieldErrors({});
    try {
      const { app, deployment } = await api.apps.create({
        name: slug,
        kind,
        repoFullName,
        branch,
        rootDir,
        // An untouched port is just the suggested one; a PORT in the env wins over it.
        port: !isStatic && port && !(envPort && !portTouched) ? Number(port) : undefined,
        nodeVersion: needsNode ? nodeVersion : nodeVersion || '20',
        env,
        steps,
        deploy,
      });
      toast.success(`${app.name} created${deploy ? ' — deploying' : ''}`);
      navigate(serverPath(deploy && deployment ? `/deployments/${deployment.id}` : `/apps/${app.id}`));
    } catch (err) {
      if (err instanceof ApiError && err.issues?.length) {
        const next = {};
        for (const issue of err.issues) {
          const field = issue.path?.[0];
          if (field) next[field] = issue.message;
        }
        setFieldErrors(next);
        setFormError('Please fix the highlighted fields.');
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Failed to create app');
      }
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <>
      <FormSection step={1} title="Repository" description="Pick the GitHub repo to deploy.">
        <RepoPicker value={repoFullName} onChange={(v) => { presetTouched.current = false; setRepoFullName(v); setBranch(''); setRootDir(''); }} />
      </FormSection>

      <FormSection step={2} title="Branch" description="Which branch this app tracks.">
        <BranchPicker
          repoFullName={repoFullName}
          value={branch}
          onChange={(v) => {
            // A different branch can have different folders, so the previous selection no longer applies.
            setBranch(v);
            setRootDir('');
          }}
        />
      </FormSection>

      <FormSection step={3} title="Root directory" description="The folder that contains the app. Leave it at / unless this repo holds several projects.">
        <RootDirPicker repoFullName={repoFullName} branch={branch} value={rootDir} onChange={setRootDir} />
      </FormSection>

      <FormSection step={4} title="Project type" description="How this app is built and served.">
        <div className="space-y-3">
        <DetectionBanner detected={detected} status={detectStatus} preset={preset} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PRESETS.map(({ value, icon: Icon, title, text }) => (
            <button
              key={value}
              type="button"
              onClick={() => choosePreset(value)}
              className={`flex items-start gap-3 rounded-lg border p-4 text-left transition ${
                preset === value ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
              <span>
                <span className="block text-sm font-medium text-[var(--text)]">
                  {title}
                  {detectedPreset(detected) === value ? <span className="ml-2 rounded-md bg-[var(--info-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--info-fg)]">Detected</span> : null}
                </span>
                <span className="block text-xs text-[var(--text-muted)]">{text}</span>
              </span>
            </button>
          ))}
        </div>
        </div>
      </FormSection>

      <FormSection step={5} title={isStatic ? 'Name' : 'Name & port'} description="The name becomes the folder name and, if routed, the URL path.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="App name"
            value={name}
            onChange={(e) => {
              setNameTouched(true);
              setName(e.target.value);
            }}
            error={fieldErrors.name}
            hint={slug && slug !== name ? `Slug: ${slug}` : undefined}
          />
          {isStatic ? null : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[var(--text)]">Port</span>
              <button
                type="button"
                onClick={() => setShowPortsModal(true)}
                className="flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                <Plug className="h-3.5 w-3.5" />
                View occupied ports
              </button>
            </div>
            <Input
              type="number"
              value={port}
              onChange={(e) => {
                setPortTouched(true);
                setPort(e.target.value);
              }}
              error={fieldErrors.port}
              placeholder="Auto-assigned"
              hint={envPort && !portTouched
                ? `Using PORT=${envPort} from your environment variables.`
                : 'Passed to your app as the PORT env var. Or set PORT in the environment variables below and it is used instead.'}
            />
          </div>
          )}
        </div>
      </FormSection>

      <OccupiedPortsModal
        open={showPortsModal}
        onClose={() => setShowPortsModal(false)}
        onSelectPort={(p) => {
          setPort(String(p));
          setPortTouched(true);
        }}
        currentPort={port}
      />

      {needsNode ? (
        <FormSection step={6} title="Node version">
          <NodeVersionPicker repoFullName={repoFullName} branch={branch} rootDir={rootDir} value={nodeVersion} onChange={setNodeVersion} />
        </FormSection>
      ) : null}

      {preset === 'html' ? null : (
      <FormSection step={7} title="Environment variables" description={isStatic ? 'Baked into the build (VITE_*, REACT_APP_*...), so changing them needs a redeploy.' : undefined}>
        <EnvEditor value={env} onChange={setEnv} />
      </FormSection>
      )}

      <FormSection step={8} title="Deploy steps" description="What runs, in order, on every deploy.">
        {steps.length ? <StepsEditor value={steps} kind={kind} port={port || null} onChange={(v) => { setStepsTouched(true); setSteps(v); }} /> : (
          <p className="text-sm text-[var(--text-muted)]">Pick a name to load the default pipeline.</p>
        )}
      </FormSection>

      {formError ? <p className="text-sm text-[var(--danger-fg)]">{formError}</p> : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button variant="ghost" disabled={!canSubmit} loading={submitting === 'create'} onClick={() => submit(false)}>
          Create
        </Button>
        <Button disabled={!canSubmit} loading={submitting === 'deploy'} onClick={() => submit(true)}>
          Create &amp; Deploy
        </Button>
      </div>
    </>
  );
}
