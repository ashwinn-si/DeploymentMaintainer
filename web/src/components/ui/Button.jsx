import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const SIZES = {
  sm: 'min-h-8 px-3 text-[13px] max-sm:min-h-10',
  md: 'min-h-9 px-4 text-sm max-sm:min-h-10',
  lg: 'min-h-10 px-5 text-sm max-sm:min-h-10',
  icon: 'min-h-9 min-w-9 p-2 max-sm:min-h-10 max-sm:min-w-10',
};

const VARIANTS = {
  primary: 'border border-transparent bg-accent text-accent-contrast hover:bg-accent-hover',
  ghost:
    'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
  danger: 'border border-transparent bg-[var(--danger-solid)] text-white hover:brightness-90',
};

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className = '', children, ...rest },
  ref
) {
  const classes = [
    'btn-base inline-flex items-center justify-center gap-2 whitespace-nowrap',
    'disabled:opacity-50 disabled:pointer-events-none',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
    SIZES[size] ?? SIZES.md,
    VARIANTS[variant] ?? VARIANTS.primary,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button ref={ref} className={classes} disabled={disabled || loading} {...rest}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
});
