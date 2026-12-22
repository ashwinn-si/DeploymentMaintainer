import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { Button } from './ui/Button.jsx';
import { isHtml, prepareSite } from '../lib/siteFiles.js';
import { buildPreview } from '../lib/sitePreview.js';

const MAX_PROBLEMS = 20;
const PAUSE_MS = 600;

// Runs the draft in an isolated frame and lists what went wrong. `onOpen(path, line)` jumps to a file in the editor.
export function SitePreview({ files, title, onOpen }) {
  const frame = useRef(null);
  const [draft, setDraft] = useState(files);
  const [page, setPage] = useState('index.html');
  const [run, setRun] = useState(0);
  const [problems, setProblems] = useState([]);

  // Wait for a pause in typing before running it again.
  useEffect(() => {
    const timer = setTimeout(() => setDraft(files), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [files]);

  const site = useMemo(() => prepareSite(draft, title), [draft, title]);
  const pages = site.files.map((f) => f.path).filter(isHtml);
  const shown = pages.includes(page) ? page : 'index.html';
  const built = useMemo(() => buildPreview(site.files, shown), [site, shown]);
  const empty = !pages.includes('index.html');

  // A new key gives every run a fresh frame, so timers and globals of the previous one are gone.
  useEffect(() => {
    setProblems([]);
    setRun((n) => n + 1);
  }, [built]);

  useEffect(() => {
    const onMessage = (e) => {
      if (!frame.current || e.source !== frame.current.contentWindow || e.data?.source !== 'site-preview') return;
      const { type } = e.data;
      if (type === 'ready') {
        // The sandboxed frame has no origin to address; it only accepts messages from this window.
        frame.current.contentWindow.postMessage({ html: built.html }, '*');
      } else if (type === 'navigate') {
        setPage(String(e.data.page));
      } else if (type === 'problem') {
        const file = String(e.data.file ?? '');
        // Inline scripts are reported under the frame's own address.
        const source = site.sources.get(built.urls.get(file) ?? (file.includes('/site-preview.html') ? shown : ''));
        const line = source ? Number(e.data.line) - source.lineOffset : 0;
        const problem = { message: String(e.data.message).slice(0, 500), path: source?.path ?? null, line: line > 0 ? line : null };
        setProblems((list) => (list.length >= MAX_PROBLEMS || list.some((p) => p.message === problem.message && p.line === problem.line) ? list : [...list, problem]));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [built, site, shown]);

  const restart = () => {
    setProblems([]);
    setRun((n) => n + 1);
  };

  return (
    <div className="space-y-3">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-[var(--text-secondary)]">
          Preview{shown === 'index.html' ? '' : <span className="font-mono"> · {shown}</span>}
        </p>
        <div className="flex items-center gap-2">
          {shown === 'index.html' ? null : (
            <Button type="button" size="sm" variant="ghost" onClick={() => setPage('index.html')}>
              Back to index.html
            </Button>
          )}
          <Button type="button" size="sm" variant="ghost" disabled={empty} onClick={restart}>
            <RotateCw className="h-4 w-4" />
            Reload
          </Button>
        </div>
      </div>

      {empty ? (
        <div className="flex h-[440px] items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] p-6 text-center text-sm text-[var(--text-muted)]">
          Paste some HTML or upload a folder to see it here.
        </div>
      ) : (
        // No allow-same-origin: the pasted code must never share an origin with the dashboard.
        // White, like a browser tab: most pages rely on it.
        <iframe
          key={run}
          ref={frame}
          title="Site preview"
          src="/site-preview.html"
          sandbox="allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox"
          className="h-[440px] w-full rounded-lg border border-[var(--border)] bg-white"
        />
      )}

      {problems.length || site.missing.length ? (
        <div role="status" className="space-y-2 rounded-lg border border-[var(--warning-fg)]/30 bg-[var(--warning-bg)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          <p className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
            <AlertTriangle className="h-4 w-4 text-[var(--warning-fg)]" />
            Problems found
          </p>
          <ul className="custom-scrollbar max-h-40 space-y-1 overflow-y-auto">
            {site.missing.map((m) => (
              <li key={`${m.page} ${m.path}`}>
                <span className="font-mono">{m.page}</span> loads <span className="font-mono">{m.path}</span>, which is not in the site.
              </li>
            ))}
            {problems.map((p) => (
              <li key={`${p.path} ${p.line} ${p.message}`} className="break-words">
                {p.path && onOpen ? (
                  <button type="button" onClick={() => onOpen(p.path, p.line)} className="font-mono font-medium text-[var(--accent)] hover:underline">
                    {p.path}{p.line ? `:${p.line}` : ''}
                  </button>
                ) : null}{' '}
                {p.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
