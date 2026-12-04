import { NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth, useCurrentUser } from './AuthContext'
import { modules } from './modules'
import { Badge, Button } from '../components/ui'
import { NotificationBell } from '../modules/engagement/NotificationBell'

/** Sidebar + top bar around every signed-in page. Links come from each module's `nav`. */
export function AppLayout() {
  const user = useCurrentUser()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const links = modules.flatMap((m) => m.nav).filter((item) => item.roles.includes(user.role))

  const onSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">L</span> LearnX</div>
        {user.mustChangePassword ? null : (
          <nav className="nav" aria-label="Main">
            {links.map((item) => (
              <NavLink key={item.to} to={item.to} end>
                <span className="nav-icon" aria-hidden>{item.icon ?? '•'}</span> {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </aside>
      <div className="main">
        <header className="topbar">
          {user.mustChangePassword ? null : <NotificationBell />}
          <div className="user-chip">
            <span className="avatar" aria-hidden>{user.fullName.charAt(0).toUpperCase()}</span>
            <div>
              <div><strong>{user.fullName}</strong></div>
              <Badge value={user.role} />
            </div>
          </div>
          <Button variant="secondary" onClick={onSignOut}>Sign out</Button>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
