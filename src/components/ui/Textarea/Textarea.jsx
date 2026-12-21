import { useId } from "react"
export default function Textarea(props) {
  const {
    label,
    error,
    placeholder,
    rows = 4,
    value,
    name,
    id,
    onChange,
    required = false,
    className = '',
    dark = false,
    strongPlaceholder = false,
    ...rest
  } = props

  const generatedId = useId()
  const textareaId = id || name || generatedId
  const errorId = error && textareaId ? `${textareaId}-error` : undefined

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={textareaId} className={`block text-sm font-medium mb-1 ${dark ? 'text-gray-200' : 'text-neutral-text-soft'}`}>
          {label} {required && <span className="text-danger">*</span>}
        </label>
      )}
      <textarea
        id={textareaId}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        required={required}
        aria-invalid={!!error}
        aria-describedby={errorId}
        className={`block w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent ${
          dark
            ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
            : `bg-surface border-neutral-border text-neutral-text-strong ${strongPlaceholder ? 'placeholder-neutral' : 'placeholder-neutral-icon'}`
        } ${error ? 'border-danger' : ''}`}
        {...rest}
      />
      {error && <p id={errorId} role="alert" className={`mt-1 text-sm ${dark ? 'text-danger-light' : 'text-danger-strong'}`}>{error}</p>}
    </div>
  )
}
