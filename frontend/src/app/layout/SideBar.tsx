import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Link } from 'react-router'
import { Logo } from '../../components/Logo'
import type { Section } from '../sections'
import type { CurrentUser, Role } from '../types'
import { SideSection } from './SideSection'

/** The name of each role. */
const roleTitle: Record<Role, string> = {
  student: 'Student panel',
  lecturer: 'Lecturer panel',
  admin: 'Admin panel',
}

/** What SideBar needs. */
type SideBarProps = {
  user: CurrentUser
  locked: boolean
  sections: Section[]
  collapsed: boolean
  pathname: string
  setCollapsed: Dispatch<SetStateAction<boolean>>
}

/** The menu on the left: the logo, my role and the links of each module. */
export function SideBar({ user, locked, sections, collapsed, pathname, setCollapsed }: SideBarProps) {
  return (
    <aside className="sidebar">
      <div style={{ display: 'grid', gap: '0.7rem' }}>
        <Link to="/" className="brand">
          <Logo />
        </Link>
        <span className={`role-pill role-pill-${user.role}`}>
          <span className="role-dot" />
          {roleTitle[user.role]}
        </span>
      </div>
      {locked ? null : (
        <nav className="nav" aria-label="Main">
          {sections.map((g) => (
            <SideSection key={g.key} section={g} collapsed={collapsed} pathname={pathname} />
          ))}
        </nav>
      )}
      <div className="sidebar-foot">
        <button
          className="collapse-btn"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          <span className="collapse-label">Collapse</span>
        </button>
      </div>
    </aside>
  )
}
