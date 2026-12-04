// Name kept for existing imports; renders the flat bordered card from the new design system.
const VARIANTS = {
  strong: 'overlay rounded-lg',
  mid: 'card',
  light: 'card-subtle',
};

export function GlassCard({
  as: Component = 'div',
  variant = 'mid',
  interactive = false,
  className = '',
  children,
  ...rest
}) {
  const classes = [
    VARIANTS[variant] ?? VARIANTS.mid,
    'p-5',
    interactive
      ? 'cursor-pointer transition-colors duration-150 hover:border-border-strong hover:bg-surface-subtle'
      : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} {...rest}>
      {children}
    </Component>
  );
}
