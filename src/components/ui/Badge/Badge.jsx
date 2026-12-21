const VARIANTS = {
  success: 'bg-success-surface-strong text-success-text',
  warning: 'bg-warning-surface-strong text-warning-text',
  danger: 'bg-danger-surface-strong text-danger-text',
  failure: 'bg-danger-surface-strong text-danger-text',
  info: 'bg-info-surface-strong text-info-text',
  primary: 'bg-primary-light text-primary-dark',
  gray: 'bg-neutral-bg-soft text-neutral-text',
  indigo: 'bg-info-surface-strong text-info-text',
}

const SIZE_CLASSES = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-0.5 text-xs',
  lg: 'px-3 py-1 text-sm',
}

export default function Badge(props) {
  const {
    children,
    variant = 'primary',
    size = 'md',
    className = '',
  } = props

  const cls = VARIANTS[variant] || VARIANTS.primary
  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md

  return (
    <span className={`inline-flex items-center rounded-full font-medium ${sizeCls} ${cls} ${className}`}>
      {children}
    </span>
  )
}
