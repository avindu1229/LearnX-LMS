import { useState, type ReactNode } from 'react'
import { Link } from '../shared/components/Link.tsx'
import { usePath } from '../shared/router.ts'
import type { RoleModule } from '../shared/types.ts'
import { useAuth } from './AuthContext.tsx'

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')

export function Shell({ module, children }: { module: RoleModule; children: ReactNode }) {
  const { user, logout } = useAuth()
  const path = usePath()
  const [open, setOpen] = useState(false)

  const href = (slug: string) => (slug ? `${module.base}/${slug}` : module.base)
  const ready = module.nav.filter((n) => n.page)
  const soon = module.nav.filter((n) => !n.page)

  const item = (n: (typeof module.nav)[number], tag?: string) => (
    <Link key={n.slug} to={href(n.slug)} className={path === href(n.slug) ? 'active' : ''} onClick={() => setOpen(false)}>
      {n.label}
      {tag && <small className="soon-tag">{tag}</small>}
    </Link>
  )

  return (
    <div className="shell">
      {open && <button className="scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <aside className={`sidebar glass ${open ? 'open' : ''}`}>
        <Link to={module.base} className="brand"><span className="logo">L</span> LearnX</Link>
        <p className="side-label">{user.role} workspace</p>
        <nav aria-label="Main">
          {ready.map((n) => item(n))}
          {soon.length > 0 && <p className="side-label">More modules</p>}
          {soon.map((n) => item(n, 'Soon'))}
        </nav>
        <button className="side-logout" onClick={logout}>Log out</button>
      </aside>
      <div className="main-col">
        <header className="topbar-app glass">
          <button className="menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}>☰</button>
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
