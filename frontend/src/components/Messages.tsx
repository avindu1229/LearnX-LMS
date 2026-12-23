import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** A coloured message box: error, success, info or warning. */
export function Alert({
  kind = 'error',
  children,
}: {
  kind?: 'error' | 'success' | 'info' | 'warning'
  children: ReactNode
}) {
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}

/** A friendly message when a list is empty. */
export function EmptyState({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon?: LucideIcon
  children?: ReactNode
}) {
  return (
    <div className="empty">
      {Icon ? (
        <span className="empty-icon">
          <Icon size={20} />
        </span>
      ) : null}
      <strong>{title}</strong>
      {children ? <p className="muted">{children}</p> : null}
    </div>
  )
}
