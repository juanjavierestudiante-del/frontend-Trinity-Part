import Alert from '../Alert/Alert'

export default function Toast({
  type = 'info',
  children,
  onDismiss,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-[60] px-3 md:bottom-6 ${className}`}
    >
      <div className="pointer-events-auto mx-auto w-full max-w-md">
        <Alert type={type} onDismiss={onDismiss} className="shadow-brand-lg">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="min-w-0 flex-1">{children}</span>
            {actionLabel && onAction ? (
              <button
                type="button"
                onClick={onAction}
                className="min-h-11 shrink-0 rounded-md px-2 font-semibold underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-current"
              >
                {actionLabel}
              </button>
            ) : null}
          </div>
        </Alert>
      </div>
    </div>
  )
}
