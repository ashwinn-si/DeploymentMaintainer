import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Download } from 'lucide-react';
import { Button } from './ui/Button.jsx';
import { Tabs } from './ui/Tabs.jsx';
import { useServer } from '../context/ServerContext.jsx';
import { downloadFile } from '../lib/download.js';
import { formatBytes, formatDuration } from '../lib/format.js';

const PRESETS = [
  { label: 'Last hour', ms: 3600 * 1000 },
  { label: 'Last 24h', ms: 24 * 3600 * 1000 },
  { label: 'Last 7 days', ms: 7 * 24 * 3600 * 1000 },
  { label: 'Everything', ms: null },
];
const STREAMS = [
  { value: 'both', label: 'Both' },
  { value: 'out', label: 'Output' },
  { value: 'err', label: 'Errors' },
];

// <input type="datetime-local"> works in local time without a zone; Date round-trips it.
function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const INPUT_CLASS = 'field-base min-h-[44px] w-full rounded-2xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none';

export function LogExport({ appId, appName }) {
  const { api } = useServer();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [stream, setStream] = useState('both');
  const [rotation, setRotation] = useState(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    api.apps.logFiles(appId).then(setRotation).catch(() => setRotation(null));
  }, [api, appId]);

  const applyPreset = (ms) => {
    setFrom(ms === null ? '' : toLocalInput(new Date(Date.now() - ms)));
    setTo('');
  };

  const invalid = from && to && new Date(from) > new Date(to);
  const rotated = rotation?.files.filter((f) => f.rotated && f.stream === 'out') ?? [];

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadFile(
        api.apps.logsExportUrl(appId, {
          from: from ? new Date(from).toISOString() : undefined,
          to: to ? new Date(to).toISOString() : undefined,
          stream,
        }),
        { fallbackFilename: `${appName}-logs.log`, errorMessage: 'Log export failed' },
      );
      toast.success('Logs exported');
    } catch (err) {
      toast.error(err.message || 'Log export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-[var(--premium-border)] p-3 sm:p-4">
      <div>
        <p className="text-sm font-semibold text-[var(--text-primary)]">Export logs</p>
        <p className="text-xs text-[var(--text-muted)]">
          Download the log files for a time range, including rotated files.
          {rotation?.averageRotationMs
            ? ` Logs rotate about every ${formatDuration(rotation.averageRotationMs)}; ${rotated.length} rotated file${rotated.length === 1 ? '' : 's'} (${formatBytes(rotated.reduce((n, f) => n + f.size, 0))}) kept.`
            : ' No rotated files yet, so exports come from the current log.'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Button key={p.label} size="sm" variant="ghost" onClick={() => applyPreset(p.ms)}>
            {p.label}
          </Button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">From</span>
          <input type="datetime-local" className={INPUT_CLASS} value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">To (blank = now)</span>
          <input type="datetime-local" className={INPUT_CLASS} value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
      {invalid ? <p className="text-xs text-rose-500">"From" must be before "To".</p> : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={STREAMS} value={stream} onChange={setStream} />
        <Button size="sm" loading={exporting} disabled={invalid} onClick={handleExport}>
          <Download className="h-4 w-4" />
          Export
        </Button>
      </div>
    </div>
  );
}
