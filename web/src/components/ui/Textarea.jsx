import { useId } from 'react';

const FIELD_BASE =
  'field-base w-full min-h-9 rounded-md px-3 py-2 outline-none text-fg font-mono text-[13px]';

export function Textarea({ label, hint, error, className = '', id, rows = 4, ...rest }) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={inputId} className="block text-[13px] font-medium text-fg-secondary">
          {label}
        </label>
      ) : null}
      <textarea
        id={inputId}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        className={[FIELD_BASE, className].filter(Boolean).join(' ')}
        {...rest}
      />
      {hint && !error ? <p className="text-xs text-muted-fg">{hint}</p> : null}
      {error ? <p className="text-xs text-danger-fg">{error}</p> : null}
    </div>
  );
}
