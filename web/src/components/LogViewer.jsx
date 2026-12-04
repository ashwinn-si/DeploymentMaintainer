import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, ArrowDownToLine, Pause } from 'lucide-react';
import toast from 'react-hot-toast';
import { downloadFile } from '../lib/download.js';
import { isTableLine, stripAnsi } from '../lib/ansi.js';

const STREAM_CLASS = {
  stderr: 'text-[var(--danger-fg)]',
  error: 'text-[var(--danger-fg)]',
  cmd: 'text-[var(--accent)]',
  info: 'text-[var(--text-muted)]',
  stdout: 'text-[var(--text-secondary)]',
};

const MAX_RENDERED = 3000;

export function LogViewer({
  entries = [],
  steps = [],
  downloadUrl,
  filename = 'deployment.log',
  className = '',
  stepFilter: controlledStepFilter,
  onStepFilterChange,
}) {
  const [autoScroll, setAutoScroll] = useState(true);
  const [internalStepFilter, setInternalStepFilter] = useState('all');
  const stepFilter = controlledStepFilter ?? internalStepFilter;
  const setStepFilter = onStepFilterChange ?? setInternalStepFilter;
  const scrollRef = useRef(null);
  const bottomRef = useRef(null);

  const filtered = useMemo(
    () => (stepFilter === 'all' ? entries : entries.filter((e) => e.step === stepFilter)),
    [entries, stepFilter]
  );
  const visible = filtered.length > MAX_RENDERED ? filtered.slice(filtered.length - MAX_RENDERED) : filtered;
  const hiddenCount = filtered.length - visible.length;

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [visible.length, autoScroll]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    if (!atBottom && autoScroll) setAutoScroll(false);
  };

  const handleCopy = async () => {
    const text = filtered.map((e) => stripAnsi(e.text)).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Log copied');
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  const handleDownload = async () => {
    try {
      await downloadFile(downloadUrl, { fallbackFilename: filename, errorMessage: 'Could not download log' });
    } catch (err) {
      toast.error(err.message || 'Could not download log');
    }
  };

  return (
    <div className={['flex min-w-0 flex-col gap-2', className].join(' ')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {steps.length ? (
          <div className="inline-flex max-w-full flex-wrap gap-0.5 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] p-0.5">
            <button
              type="button"
              onClick={() => setStepFilter('all')}
              className={[
                'min-h-7 rounded-[5px] border px-2.5 text-xs font-medium transition-colors',
                stepFilter === 'all' ? 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]' : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]',
              ].join(' ')}
            >
              All
            </button>
            {steps.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepFilter(s.id)}
                className={[
                  'min-h-7 rounded-[5px] border px-2.5 text-xs font-medium transition-colors',
                  stepFilter === s.id ? 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]' : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]',
                ].join(' ')}
              >
                {s.label ?? s.type}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoScroll((v) => !v)}
            title={autoScroll ? 'Pause auto-scroll' : 'Resume auto-scroll'}
            className={[
              'flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md transition-colors',
              autoScroll ? 'text-[var(--accent)] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text)]',
            ].join(' ')}
          >
            {autoScroll ? <ArrowDownToLine className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy log"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
          >
            <Copy className="h-4 w-4" />
          </button>
          {downloadUrl ? (
            <button
              type="button"
              onClick={handleDownload}
              title="Download log"
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
            >
              <Download className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="custom-scrollbar h-[520px] min-h-[380px] max-h-[65vh] overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-4 font-mono text-[12px] leading-relaxed"
      >
        {hiddenCount > 0 ? (
          <p className="mb-2 text-[11px] text-[var(--text-muted)]">Showing last {MAX_RENDERED.toLocaleString()} of {filtered.length.toLocaleString()} lines</p>
        ) : null}
        {visible.length === 0 ? (
          <p className="text-[var(--text-muted)]">No log output yet.</p>
        ) : (
          visible.map((entry) => {
            const text = stripAnsi(entry.text);
            return (
              <div
                key={entry.i}
                className={[
                  isTableLine(text) ? 'whitespace-pre w-max min-w-full' : 'whitespace-pre-wrap break-all',
                  STREAM_CLASS[entry.stream] ?? 'text-[var(--text-secondary)]',
                ].join(' ')}
              >
                {text}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
