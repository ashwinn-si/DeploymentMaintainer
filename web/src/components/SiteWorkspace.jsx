import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FolderUp, Trash2, Upload } from 'lucide-react';
import { Button } from './ui/Button.jsx';
import { Tabs } from './ui/Tabs.jsx';
import { Textarea } from './ui/Textarea.jsx';
import { SitePreview } from './SitePreview.jsx';
import { UploadError, addFiles, isImage, readFolder, withSlots, withoutBlankSlots } from '../lib/siteFiles.js';
import { dataUrl } from '../lib/sitePreview.js';

const PLACEHOLDERS = {
  'index.html': '<!doctype html>\n<html>…',
  'style.css': 'Optional: only if the CSS is a separate file. It is linked to the page for you.',
  'script.js': 'Optional: only if the JavaScript is a separate file. It is linked to the page for you.',
};

// Editor and live preview of a pasted or uploaded site, side by side. `files` is a list from withSlots().
export function SiteWorkspace({ files, onChange, title, error }) {
  const [selected, setSelected] = useState('index.html');
  const [reading, setReading] = useState(false);
  const fileInput = useRef(null);
  const folderInput = useRef(null);
  const textarea = useRef(null);
  const current = files.find((f) => f.path === selected) ?? files[0];
  const filled = withoutBlankSlots(files);

  const upload = async (event, read) => {
    const chosen = [...event.target.files];
    event.target.value = '';
    if (chosen.length === 0) return;
    setReading(true);
    try {
      const next = await read(chosen);
      onChange(withSlots(next));
      setSelected('index.html');
      toast.success(`${chosen.length === 1 ? chosen[0].name : `${next.length} files`} loaded`);
    } catch (err) {
      toast.error(err instanceof UploadError ? err.message : 'Could not read the files');
    } finally {
      setReading(false);
    }
  };

  const edit = (content) => onChange(files.map((f) => (f === current ? { ...f, content } : f)));
  const remove = () => {
    onChange(withSlots(files.filter((f) => f !== current)));
    setSelected('index.html');
  };

  const open = (path, line) => {
    const file = files.find((f) => f.path === path && f.encoding === 'utf8');
    if (!file) return;
    setSelected(path);
    if (!line) return;
    // After the textarea of that file is on screen.
    requestAnimationFrame(() => {
      const el = textarea.current;
      if (!el) return;
      const lines = file.content.split('\n');
      const start = lines.slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0);
      el.focus();
      el.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
      el.scrollTop = Math.max(0, (el.scrollHeight / lines.length) * (line - 5));
    });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="min-w-0 space-y-3">
        <div className="flex min-h-9 flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="ghost" disabled={reading} onClick={() => fileInput.current?.click()}>
            <Upload className="h-4 w-4" />
            Upload files
          </Button>
          <Button type="button" size="sm" variant="ghost" loading={reading} onClick={() => folderInput.current?.click()}>
            <FolderUp className="h-4 w-4" />
            Upload folder
          </Button>
          <input ref={fileInput} type="file" multiple className="hidden" aria-label="Upload files" onChange={(e) => upload(e, (list) => addFiles(files, list))} />
          <input ref={folderInput} type="file" webkitdirectory="" className="hidden" aria-label="Upload folder" onChange={(e) => upload(e, readFolder)} />
        </div>

        <Tabs value={current.path} onChange={setSelected} tabs={files.map((f) => ({ value: f.path, label: f.path }))} />

        {current.encoding === 'base64' ? (
          <div className="flex h-[360px] flex-col items-center justify-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-sm text-[var(--text-muted)]">
            {isImage(current.path) ? <img src={dataUrl(current)} alt={current.path} className="max-h-72 max-w-full object-contain" /> : 'This file cannot be edited as text.'}
          </div>
        ) : (
          <Textarea
            key={current.path}
            ref={textarea}
            aria-label={current.path}
            rows={18}
            wrap="off"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            value={current.content}
            onChange={(e) => edit(e.target.value)}
            placeholder={PLACEHOLDERS[current.path]}
            className="custom-scrollbar"
          />
        )}

        <div className="flex min-h-8 items-center justify-between gap-3">
          <p className="text-xs text-[var(--text-muted)]">
            {filled.length > 3 ? `${filled.length} files. ` : ''}Uploading a folder replaces everything here; uploading files adds or replaces them.
          </p>
          {current.path !== 'index.html' && filled.includes(current) ? (
            <Button type="button" size="sm" variant="ghost" onClick={remove}>
              <Trash2 className="h-4 w-4" />
              Remove file
            </Button>
          ) : null}
        </div>
        {error ? <p className="text-sm text-[var(--danger-fg)]">{error}</p> : null}
      </div>

      <div className="min-w-0">
        <SitePreview files={files} title={title} onOpen={open} />
      </div>
    </div>
  );
}
