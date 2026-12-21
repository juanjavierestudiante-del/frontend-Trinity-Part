import Loader from '../Loader/Loader'

const NEUTRAL_BUTTON_CLASSES = 'bg-neutral-bg-soft text-neutral-text hover:bg-neutral-bg-hover'

const VARIANT_CLASSES = {
  primary: 'bg-primary text-white hover:bg-primary-dark',
  secondary: NEUTRAL_BUTTON_CLASSES,
  success: 'bg-success text-white hover:bg-success-hover',
  danger: 'bg-danger text-white hover:bg-danger-hover',
  warning: 'bg-warning text-white hover:bg-warning-hover',
  whatsapp: 'border-whatsapp bg-whatsapp text-whatsapp-text hover:bg-whatsapp-hover',
  onBrand: 'bg-transparent text-white hover:bg-ink/30',
  dangerSoft: 'bg-danger-surface text-danger-text hover:bg-danger-border',
  outline: 'bg-transparent border border-neutral-border text-neutral-text hover:bg-neutral-bg',
  ghost: 'bg-transparent text-neutral-text hover:bg-neutral-bg-soft',
  glass: 'border border-glass/35 bg-glass/25 text-primary-dark hover:bg-glass/35 backdrop-blur-md',
  light: NEUTRAL_BUTTON_CLASSES,
  gray: 'bg-neutral text-white hover:bg-neutral-hover',
}

const SIZE_CLASSES = {
  xs: 'h-7 px-2.5 text-xs',
  sm: 'h-9 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
  'icon-sm': 'h-9 w-9 p-0',
  icon: 'h-10 w-10 p-0',
  'icon-lg': 'h-11 w-11 p-0',
}

export default function Button(props) {
  const {
    as: Component = 'button',
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    pill = false,
    type = 'button',
    onClick,
    className = '',
    icon: Icon,
    children,
    ...rest
  } = props

  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md
  const radiusClass = pill ? 'rounded-full' : 'rounded-md'

  const isNativeButton = Component === 'button'
  const isDisabled = disabled || loading
  const base = `inline-flex min-w-0 max-w-full shrink-0 touch-manipulation items-center justify-center gap-2 border border-transparent text-center font-semibold leading-none whitespace-nowrap transition-[background-color,border-color,color,box-shadow,opacity,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${radiusClass} ${sizeClass}`

  const handleClick = (event) => {
    if (isDisabled && !isNativeButton) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    onClick?.(event)
  }

  return (
    <Component
      {...(isNativeButton ? { type } : {})}
      onClick={handleClick}
      {...(isNativeButton ? { disabled: isDisabled } : {})}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      {...(!isNativeButton && isDisabled ? { tabIndex: -1 } : {})}
      className={`${base} ${variantClass} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader size={size === 'xs' || size === 'sm' ? 'sm' : 'md'} className="shrink-0" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
      {children}
    </Component>
  )
}
