import type { ButtonHTMLAttributes } from 'react'

/** The looks a button can have. */
type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'ai'

/** The button of the app. `loading` shows a small spinner and blocks a second click. */
export function Button({
  variant = 'primary',
  loading,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button {...props} className={`btn btn-${variant} ${className}`} disabled={loading || props.disabled}>
      {loading ? <span className="spinner spinner-sm" aria-hidden /> : null}
      {children}
    </button>
  )
}
