import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * A white panel. `icon` shows a small coloured icon next to the title.
 * `ai` gives the violet AI look — use it ONLY for AI features.
 */
export function Card({
  title,
  icon: Icon,
  actions,
  ai,
  children,
  className = '',
}: {
  title?: ReactNode
  icon?: LucideIcon
  actions?: ReactNode
  ai?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`card ${ai ? 'card-ai' : ''} ${className}`}>
      {title || actions ? (
        <header className="card-header">
          {title ? (
            <div className="card-title">
              {Icon ? (
                <span className="card-title-icon">
                  <Icon size={16} />
                </span>
              ) : null}
              <h2>{title}</h2>
            </div>
          ) : (
            <span />
          )}
          {actions}
        </header>
      ) : null}
      {children}
    </section>
  )
}
