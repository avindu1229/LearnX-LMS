import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, Clock, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth, useCurrentUser } from './AuthContext'
import { CommandPalette } from './CommandPalette'
import { modules } from './modules'
import type { NavGroup, NavItem } from './types'
import { Logo } from '../components/Logo'
import { NotificationBell } from '../modules/engagement/NotificationBell'

const groupOrder: NavGroup[] = ['Overview', 'Learning', 'Teaching', 'Manage', 'Account']

/**
 * Sidebar + top bar around every signed-in page. Links come from each module's `nav`,
 * grouped into sections by `group`. You should not need to edit this file for module work.
 */
export function AppLayout() {
  const user = useCurrentUser()
  const { pathname } = useLocation()
  const links = modules.flatMap((m) => m.nav).filter((item) => item.roles.includes(user.role))
  const groups = groupOrder
    .map((g) => ({ name: g, items: links.filter((l) => (l.group ?? 'Learning') === g) }))
    .filter((g) => g.items.length > 0)
  const current = links.find((l) => l.to === pathname)

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('learnx:sidebar') === 'collapsed')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [openedAt, setOpenedAt] = useState(pathname)

  // Close the mobile menu after moving to another page.
  if (openedAt !== pathname) { setOpenedAt(pathname); setMobileOpen(false) }

  useEffect(() => { localStorage.setItem('learnx:sidebar', collapsed ? 'collapsed' : 'open') }, [collapsed])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen((o) => !o) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const locked = user.mustChangePassword

  return (
    <div className={`app ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <aside className="sidebar">
        <Link to="/" className="brand"><Logo /></Link>
        {locked ? null : (
          <nav className="nav" aria-label="Main">
            {groups.map((g) => (
              <div className="nav-group" key={g.name}>
                <div className="nav-group-label">{g.name}</div>
                {g.items.map((item) => <SideLink key={item.to} item={item} collapsed={collapsed} />)}
              </div>
            ))}
          </nav>
        )}
        <div className="sidebar-foot">
          <div className="sidebar-card">
            <strong>Tip</strong>
            Press <kbd style={{ marginLeft: 0 }}>Ctrl</kbd> <kbd style={{ marginLeft: 0 }}>K</kbd> to jump to any page.
          </div>
          <button className="collapse-btn" onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            <span className="collapse-label">Collapse</span>
          </button>
        </div>
      </aside>
      {mobileOpen ? <div className="overlay" style={{ zIndex: 15 }} onClick={() => setMobileOpen(false)} /> : null}

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
            <div className="crumb">
              LearnX <ChevronRight size={14} /> <strong>{current?.label ?? 'Page'}</strong>
            </div>
          </div>
          <div className="topbar-right">
            {locked ? null : (
              <>
                <button className="search-btn" onClick={() => setPaletteOpen(true)}>
                  <Search size={16} /> <span className="search-text">Search pages…</span> <kbd>Ctrl K</kbd>
                </button>
                <NotificationBell />
              </>
            )}
            <UserMenu />
          </div>
        </header>
        <main className="content">
          {/* Each page fades in when you open it. */}
          <motion.div key={pathname} style={{ display: 'grid', gap: '1.25rem', alignContent: 'start' }}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            <Outlet />
          </motion.div>
        </main>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} links={links} />
    </div>
  )
}

function SideLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const Icon = item.icon
  return (
    <NavLink to={item.to} end className={item.ai ? 'nav-ai' : undefined} title={collapsed ? item.label : undefined}>
      {({ isActive }) => (
        <>
          {isActive ? <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
          <span className="nav-icon">{Icon ? <Icon size={18} /> : '•'}</span>
          <span className="nav-label">{item.label}</span>
          {item.ai ? <span className="nav-ai-tag">AI</span> : null}
        </>
      )}
    </NavLink>
  )
}

function UserMenu() {
  const user = useCurrentUser()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const onSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="user-chip" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
        <span className="avatar" aria-hidden>{initials(user.fullName)}</span>
        <span className="user-meta">
          <strong style={{ display: 'block', fontSize: '0.88rem', lineHeight: 1.2 }}>{user.fullName}</strong>
          <small>{user.role}</small>
        </span>
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div className="dropdown" role="menu" initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.15 }} onClick={() => setOpen(false)}>
            <div className="dropdown-head"><strong>{user.fullName}</strong><small>{user.email}</small></div>
            <hr />
            {user.mustChangePassword ? null : (
              <>
                <Link to="/profile" role="menuitem"><UserRound size={16} /> My profile</Link>
                {user.role === 'student' ? null : <Link to="/activity" role="menuitem"><Clock size={16} /> Account activity</Link>}
                <hr />
              </>
            )}
            <button role="menuitem" onClick={onSignOut}><LogOut size={16} /> Sign out</button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
