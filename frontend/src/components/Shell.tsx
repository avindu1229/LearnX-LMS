import type { ReactNode } from 'react'
import type { User } from '../api.ts'
import { usePath } from '../router.ts'
import { Link } from './Link.tsx'

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')

export function Shell({ user, onLogout, children }: { user: User; onLogout: () => void; children: ReactNode }) {
  const path = usePath()
  const links = [
    { to: '/dashboard', label: 'Dashboard' },
    ...(user.role === 'student' ? [{ to: '/courses', label: 'Browse Courses' }] : []),
  ]

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/dashboard" className="brand">
          <span className="logo">L</span> LearnX
        </Link>
        <p className="side-label">{user.role} workspace</p>
        <nav>
          {links.map((l) => (
            <Link key={l.to} to={l.to} className={path === l.to || (l.to === '/courses' && path.startsWith('/courses')) ? 'active' : ''}>
              {l.label}
            </Link>
          ))}
        </nav>
        <button className="side-logout" onClick={onLogout}>Log out</button>
      </aside>
      <div className="main-col">
        <header className="topbar-app">
          <div className="who">
            <span className="avatar">{initials(user.fullName)}</span>
            <span>
              <strong>{user.fullName}</strong>
              <small>{user.role}</small>
            </span>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  )
}
