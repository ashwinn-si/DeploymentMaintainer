import { useState } from 'react';
import { Search } from 'lucide-react';
import { Modal } from './Modal.jsx';
import { Input } from './Input.jsx';

export function SelectSheet({ label, value, onChange, options, placeholder = 'Select…', searchable = false }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((o) => o.value === value);
  const filtered = searchable && query ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase())) : options;

  return (
    <div className="space-y-1.5">
      {label ? (
        <span className="block text-[13px] font-medium text-fg-secondary">{label}</span>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-9 w-full items-center justify-between rounded-md field-base px-3 py-1.5 text-sm text-fg max-sm:min-h-10"
      >
        <span className={selected ? '' : 'text-muted-fg'}>{selected ? selected.label : placeholder}</span>
        <span className="select-caret" aria-hidden="true" />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={label || 'Select'} size="sm">
        {searchable ? (
          <Input placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} icon={Search} autoFocus />
        ) : null}
        <div className="custom-scrollbar max-h-72 space-y-1 overflow-y-auto">
          {filtered.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange?.(opt.value);
                setOpen(false);
                setQuery('');
              }}
              className={[
                'w-full rounded-md px-3 py-2 text-left text-sm transition-colors duration-150',
                opt.value === value
                  ? 'bg-accent-soft font-medium text-fg'
                  : 'text-fg-secondary hover:bg-surface-subtle',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
          {filtered.length === 0 ? <p className="px-3 py-2 text-sm text-muted-fg">No matches</p> : null}
        </div>
      </Modal>
    </div>
  );
}
