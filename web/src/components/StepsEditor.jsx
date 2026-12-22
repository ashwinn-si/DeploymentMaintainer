import { useState } from 'react';
import { GripVertical, ChevronUp, ChevronDown, Plus, Trash2, Info, HeartPulse, Copy, Check, Download } from 'lucide-react';
import { Toggle } from './ui/Toggle.jsx';
import { Input } from './ui/Input.jsx';
import { Button } from './ui/Button.jsx';

const ORDER_BEFORE = ['gitSync', 'pasteFiles', 'nodeSetup', 'writeEnv', 'install', 'build'];
// Static apps route through Nginx before the health check, so the check can see the live site.
const ORDER_AFTER = { node: ['pm2', 'healthCheck', 'nginx'], static: ['publish', 'nginx', 'healthCheck'] };
const LOCKED_TYPES = new Set(['gitSync', 'pasteFiles', 'nodeSetup']);

const LABELS = {
  gitSync: 'Sync repository',
  pasteFiles: 'Write site files',
  nodeSetup: 'Node.js setup',
  writeEnv: 'Write environment file',
  install: 'Install dependencies',
  build: 'Build',
  pm2: 'Start or restart with PM2',
  healthCheck: 'Health check',
  nginx: 'Nginx routing',
  publish: 'Publish static files',
};

function healthPrompt(path) {
  return `Add a health endpoint to this app: GET ${path} must respond with HTTP 200 (e.g. { "status": "ok" }) without needing auth, a database, CORS or any other dependency, so external services can call it.`;
}

function HealthEndpointHint({ path, port }) {
  const [copied, setCopied] = useState(false);
  const prompt = healthPrompt(path || '/health');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked: the text is still selectable
    }
  };
  return (
    <div className="space-y-2 rounded-lg border border-[var(--warning-fg)]/30 bg-[var(--warning-bg)] p-4 text-xs text-[var(--text-secondary)]">
      <p className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
        <HeartPulse className="h-4 w-4 text-[var(--warning-fg)]" />
        Needs a health endpoint in your app
      </p>
      <p>
        Many projects have no endpoint to check. If yours doesn't, the check fails and the deploy is marked failed. Add one, expose it on the app's port, then turn this step on. Paste this into your editor or AI assistant:
      </p>
      <div className="relative">
        <pre className="custom-scrollbar max-h-32 overflow-y-auto whitespace-pre-wrap rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] p-3 pr-12 font-mono text-[11px] leading-relaxed text-[var(--text)]">{prompt}</pre>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy prompt"
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-muted)] ui-transition hover:text-[var(--text)]"
        >
          {copied ? <Check className="h-4 w-4 text-[var(--success-fg)]" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

function priority(type, kind) {
  const before = ORDER_BEFORE.indexOf(type);
  if (before !== -1) return before;
  if (type === 'custom') return ORDER_BEFORE.length;
  const after = (ORDER_AFTER[kind] ?? ORDER_AFTER.node).indexOf(type);
  return ORDER_BEFORE.length + 1 + after;
}

function customIndices(value) {
  return value.map((s, i) => (s.type === 'custom' ? i : -1)).filter((i) => i !== -1);
}

function StepRow({ step, index, onToggle, onConfigChange, children }) {
  const locked = LOCKED_TYPES.has(step.type);
  return (
    <div className="card-subtle space-y-3 rounded-lg border border-[var(--border)] p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Toggle checked={step.enabled} onChange={(v) => !locked && onToggle(index, v)} disabled={locked} />
          <div>
            <p className="text-sm font-medium text-[var(--text)]">{LABELS[step.type] ?? step.type}</p>
            {locked ? <p className="text-xs text-[var(--text-muted)]">Always runs</p> : null}
          </div>
        </div>
      </div>
      {step.enabled && children ? <div className="space-y-3 pl-[52px]">{children(step.config, (patch) => onConfigChange(index, patch))}</div> : null}
    </div>
  );
}

export function StepsEditor({ value: rawValue = [], onChange, kind = 'node', port = null }) {
  // Empty config objects can be dropped by the DB layer; always hand rows a config object.
  const value = rawValue.map((s) => (s.config ? s : { ...s, config: {} }));
  const setAt = (index, patch) => onChange(value.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  const setConfigAt = (index, patch) => setAt(index, { config: { ...value[index].config, ...patch } });
  const toggleAt = (index, enabled) => setAt(index, { enabled });

  const addCustom = () => onChange([...value, { type: 'custom', enabled: true, config: { label: 'Custom step', command: '' } }]);
  const removeAt = (index) => onChange(value.filter((_, i) => i !== index));
  const moveCustom = (index, direction) => {
    const indices = customIndices(value);
    const pos = indices.indexOf(index);
    const swapPos = pos + direction;
    if (swapPos < 0 || swapPos >= indices.length) return;
    const swapIndex = indices[swapPos];
    const next = [...value];
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
    onChange(next);
  };

  // Pasted sites have no commands to run, and are published whole.
  const pasted = value.some((s) => s.type === 'pasteFiles');

  const ordered = value.map((step, index) => ({ step, index })).sort((a, b) => priority(a.step.type, kind) - priority(b.step.type, kind));
  const beforeAndCustom = ordered.filter(({ step }) => priority(step.type, kind) <= ORDER_BEFORE.length);
  const after = ordered.filter(({ step }) => priority(step.type, kind) > ORDER_BEFORE.length);

  const exportJson = () => {
    const payload = { kind, steps: ordered.map(({ step }) => ({ type: step.type, enabled: step.enabled, config: step.config })) };
    const objectUrl = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = 'pipeline-steps.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
  };

  return (
    <div className="space-y-3">
      {beforeAndCustom.map(({ step, index }) => {
        if (step.type === 'custom') {
          const indices = customIndices(value);
          const pos = indices.indexOf(index);
          return (
            <div key={index} className="card-subtle space-y-3 rounded-lg border border-[var(--border)] p-4">
              <div className="flex items-center gap-3">
                <Toggle checked={step.enabled} onChange={(v) => toggleAt(index, v)} />
                <GripVertical className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                <div className="flex-1">
                  <Input
                    value={step.config.label ?? ''}
                    onChange={(e) => setConfigAt(index, { label: e.target.value })}
                    placeholder="Step label"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={pos === 0}
                    onClick={() => moveCustom(index, -1)}
                    className="flex h-[38px] w-[38px] items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-30"
                    aria-label="Move up"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={pos === indices.length - 1}
                    onClick={() => moveCustom(index, 1)}
                    className="flex h-[38px] w-[38px] items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-30"
                    aria-label="Move down"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAt(index)}
                    className="flex h-[38px] w-[38px] items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--danger-fg)]"
                    aria-label="Remove step"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {step.enabled ? (
                <Input
                  value={step.config.command ?? ''}
                  onChange={(e) => setConfigAt(index, { command: e.target.value })}
                  placeholder="npx prisma migrate deploy"
                  className="font-mono"
                />
              ) : null}
            </div>
          );
        }

        if (step.type === 'install' || step.type === 'build') {
          return (
            <StepRow key={index} step={step} index={index} onToggle={toggleAt} onConfigChange={setConfigAt}>
              {(config, patch) => (
                <Input
                  label="Command"
                  value={config.command ?? ''}
                  onChange={(e) => patch({ command: e.target.value })}
                  hint={
                    step.type === 'build' && kind === 'static'
                      ? "BASE_PATH and PUBLIC_URL are set to this app's URL path. Vite and Astro get --base added automatically when the command is the default."
                      : undefined
                  }
                  className="font-mono"
                />
              )}
            </StepRow>
          );
        }

        return <StepRow key={index} step={step} index={index} onToggle={toggleAt} onConfigChange={setConfigAt} />;
      })}

      {pasted ? null : (
      <div className="flex items-start gap-2 rounded-lg bg-[var(--accent-soft)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
        <span>Custom step commands run directly (shell:false) — pipes, <code>&amp;&amp;</code> and other shell operators aren't supported. Use one command per step.</span>
      </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {pasted ? null : (
          <Button type="button" variant="ghost" size="sm" onClick={addCustom}>
            <Plus className="h-4 w-4" />
            Add custom step
          </Button>
        )}
        <Button type="button" variant="ghost" size="sm" onClick={exportJson}>
          <Download className="h-4 w-4" />
          Export JSON
        </Button>
      </div>

      {after.map(({ step, index }) => {
        if (step.type === 'pm2') {
          return (
            <StepRow key={index} step={step} index={index} onToggle={toggleAt} onConfigChange={setConfigAt}>
              {(config, patch) => (
                <Input label="Start command" value={config.command ?? ''} onChange={(e) => patch({ command: e.target.value })} className="font-mono" />
              )}
            </StepRow>
          );
        }
        if (step.type === 'healthCheck') {
          return (
            <div key={index} className="space-y-3">
            <StepRow step={step} index={index} onToggle={toggleAt} onConfigChange={setConfigAt}>
              {(config, patch) => (
                <>
                  <Input label="Path" value={config.path ?? '/health'} onChange={(e) => patch({ path: e.target.value })} className="font-mono" />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Timeout (sec)"
                      type="number"
                      value={config.timeoutSec ?? 60}
                      onChange={(e) => patch({ timeoutSec: Number(e.target.value) })}
                    />
                    <Input
                      label="Interval (sec)"
                      type="number"
                      value={config.intervalSec ?? 2}
                      onChange={(e) => patch({ intervalSec: Number(e.target.value) })}
                    />
                  </div>
                  <Toggle checked={config.autoRollback !== false} onChange={(v) => patch({ autoRollback: v })} label="Auto-rollback on failure" />
                </>
              )}
            </StepRow>
            {kind === 'node' ? <HealthEndpointHint path={step.config?.path || '/health'} port={port} /> : null}
            </div>
          );
        }
        if (step.type === 'publish' && !pasted) {
          return (
            <StepRow key={index} step={step} index={index} onToggle={toggleAt} onConfigChange={setConfigAt}>
              {(config, patch) => (
                <Input
                  label="Static directory"
                  value={config.staticDir ?? '.'}
                  onChange={(e) => patch({ staticDir: e.target.value })}
                  hint="Folder inside the repo that contains index.html (e.g. . or dist), or auto to pick dist, build or out after a build. Copied to the served location on each deploy."
                  className="font-mono"
                />
              )}
            </StepRow>
          );
        }
        if (step.type === 'nginx') {
          return (
            <StepRow key={index} step={step} index={index} onToggle={toggleAt} onConfigChange={setConfigAt}>
              {(config, patch) => (
                <>
                  <Input label="Path" value={config.path ?? ''} onChange={(e) => patch({ path: e.target.value })} className="font-mono" />
                  {kind === 'static' ? null : (
                    <Toggle checked={config.stripPrefix !== false} onChange={(v) => patch({ stripPrefix: v })} label="Strip path prefix" />
                  )}
                </>
              )}
            </StepRow>
          );
        }
        if (step.type === 'publish') return <StepRow key={index} step={step} index={index} onToggle={toggleAt} onConfigChange={setConfigAt} />;
        return null;
      })}
    </div>
  );
}
