import { Logo } from '../../../components/Logo'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** Frame for the public sign-in / sign-up pages. */
export function AuthShell({ title, subtitle, wide, children }: { title: string; subtitle?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <div className="public">
      <div className={`card auth-card ${wide ? 'wide' : ''}`}>
        <Link to="/" className="brand"><Logo /></Link>
        <h1>{title}</h1>
        {subtitle ? <p className="muted" style={{ marginBottom: '1.25rem' }}>{subtitle}</p> : null}
        {children}
      </div>
    </div>
  )
}
