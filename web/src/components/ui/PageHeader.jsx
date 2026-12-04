// `icon` is accepted for compatibility but no longer rendered. `eyebrow` renders as a small muted line above the title.
export function PageHeader({ icon: _Icon, eyebrow, title, actions, children }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        {eyebrow ? <p className="text-xs text-muted-fg">{eyebrow}</p> : null}
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-fg">{title}</h1>
        {children ? <p className="text-sm text-muted-fg">{children}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
