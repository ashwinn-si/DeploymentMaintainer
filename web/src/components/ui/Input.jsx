import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const FIELD_BASE =
  'field-base w-full min-h-9 rounded-md py-1.5 text-sm outline-none text-fg max-sm:min-h-10';

export function Input({ label, hint, icon: Icon, error, className = '', id, ...rest }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const isPassword = rest.type === 'password';
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={inputId} className="block text-[13px] font-medium text-fg-secondary">
          {label}
        </label>
      ) : null}
      <div className="relative">
        {Icon ? (
          <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-fg" />
        ) : null}
        <input
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          className={[FIELD_BASE, Icon ? 'pl-9' : 'pl-3', isPassword ? 'pr-10' : 'pr-3', className]
            .filter(Boolean)
            .join(' ')}
          {...rest}
          type={isPassword && revealed ? 'text' : rest.type}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            aria-pressed={revealed}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-fg transition-colors hover:text-fg"
          >
            {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        ) : null}
      </div>
      {hint && !error ? <p className="text-xs text-muted-fg">{hint}</p> : null}
      {error ? <p className="text-xs text-danger-fg">{error}</p> : null}
    </div>
  );
}
