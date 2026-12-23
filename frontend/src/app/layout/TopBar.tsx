import { ChevronRight, Menu, Search } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { NotificationBell } from '../../modules/engagement/notifications/NotificationBell'
import type { NavItem } from '../types'
import { UserMenu } from './UserMenu'

/** What TopBar needs. */
type TopBarProps = {
  setMobileOpen: Dispatch<SetStateAction<boolean>>
  current: NavItem | undefined
  locked: boolean
  setPaletteOpen: Dispatch<SetStateAction<boolean>>
}

/** The bar at the top: page name, search, bell and my menu. */
export function TopBar({ setMobileOpen, current, locked, setPaletteOpen }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div className="crumb">
          LearnX
          {current ? (
            <>
              <ChevronRight size={14} /> <strong>{current.label}</strong>
            </>
          ) : null}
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
  )
}
