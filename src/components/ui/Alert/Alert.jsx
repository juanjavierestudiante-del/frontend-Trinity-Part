const VARIANTS = {
  success: {
    bg: 'bg-success-surface',
    text: 'text-success-text',
    border: 'border-success-border',
    iconColor: 'text-success',
  },
  danger: {
    bg: 'bg-danger-surface',
    text: 'text-danger-text',
    border: 'border-danger-border',
    iconColor: 'text-danger',
  },
  warning: {
    bg: 'bg-warning-surface',
    text: 'text-warning-text',
    border: 'border-warning-border',
    iconColor: 'text-warning',
  },
  info: {
    bg: 'bg-info-surface',
    text: 'text-info-text',
    border: 'border-info-border',
    iconColor: 'text-info',
  },
  loading: {
    bg: 'bg-primary-light/30',
    text: 'text-primary-dark',
    border: 'border-primary/20',
    iconColor: 'text-primary',
  },
  empty: {
    bg: 'bg-neutral-bg',
    text: 'text-neutral-hover',
    border: 'border-neutral-line',
    iconColor: 'text-neutral-icon',
  },
}

export default function Alert(props) {
  const {
    type = 'info',
    children,
    onDismiss,
    icon: CustomIcon,
    className = '',
  } = props

  const config = VARIANTS[type] || VARIANTS.info

  return (
    <div
      role={type === 'danger' || type === 'warning' ? 'alert' : 'status'}
      aria-live={type === 'danger' || type === 'warning' ? 'assertive' : 'polite'}
      className={`flex items-start gap-3 rounded-card border p-4 shadow-sm ${config.bg} ${config.text} ${config.border} ${className}`}
    >
      {CustomIcon ? (
        <span className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconColor}`}>{CustomIcon}</span>
      ) : null}
      <div className="flex-1 text-sm">{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className={`ml-auto flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-lg leading-none opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-current ${config.text}`}
          aria-label="Cerrar"
        >
          ✕
        </button>
      )}
    </div>
  )
}
