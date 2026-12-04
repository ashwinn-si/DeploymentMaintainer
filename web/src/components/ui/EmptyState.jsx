export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
      {Icon ? (
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-bg text-muted-fg">
          <Icon className="h-[18px] w-[18px]" />
        </div>
      ) : null}
      <h3 className="text-sm font-semibold text-fg">{title}</h3>
      {description ? <p className="max-w-sm text-[13px] text-muted-fg">{description}</p> : null}
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}
