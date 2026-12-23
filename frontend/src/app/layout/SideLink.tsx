import { motion } from 'motion/react'
import { NavLink } from 'react-router'
import type { NavItem } from '../types'

/** One link in the menu. */
export function SideLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end
      className={item.ai ? 'nav-ai' : undefined}
      title={collapsed ? item.label : undefined}
    >
      {({ isActive }) => (
        <>
          {isActive ? (
            <motion.span
              layoutId="nav-pill"
              className="nav-pill"
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            />
          ) : null}
          <span className="nav-icon">{Icon ? <Icon size={18} /> : '•'}</span>
          <span className="nav-label">{item.label}</span>
          {item.ai ? <span className="nav-ai-tag">AI</span> : null}
        </>
      )}
    </NavLink>
  )
}
