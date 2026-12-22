// A numbered card of a long form (New app).
export function FormSection({ step, title, description, children }) {
  return (
    <section className="card rounded-lg p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
          {step}
        </span>
        <div>
          <h2 className="text-base font-semibold text-[var(--text)]">{title}</h2>
          {description ? <p className="text-xs text-[var(--text-muted)]">{description}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}
