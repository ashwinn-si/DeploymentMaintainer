export function Tabs({ tabs, value, onChange, variant = 'underline', className = '' }) {
  const segmented = variant === 'segmented';
  return (
    <div
      role="tablist"
      className={[
        segmented
          ? 'inline-flex items-center gap-0.5 rounded-md bg-surface-subtle p-0.5 border border-border'
          : 'custom-scrollbar flex items-center gap-1 overflow-x-auto border-b border-border',
        className,
      ].join(' ')}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(tab.value)}
            className={[
              'whitespace-nowrap text-sm font-medium transition-colors duration-150',
              'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus-ring)]',
              segmented
                ? [
                    'min-h-7 rounded-[5px] border px-3 py-1 text-[13px]',
                    active
                      ? 'border-border bg-surface text-fg'
                      : 'border-transparent text-muted-fg hover:text-fg',
                  ].join(' ')
                : [
                    '-mb-px min-h-10 border-b-2 px-3 py-2',
                    active
                      ? 'border-accent text-fg'
                      : 'border-transparent text-muted-fg hover:text-fg',
                  ].join(' '),
            ].join(' ')}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
