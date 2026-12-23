import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useCurrentUser } from '../AuthContext'
import { sectionsFor } from '../sections'
import { CommandPalette } from './CommandPalette'
import { SideBar } from './SideBar'
import { TopBar } from './TopBar'

/**
 * Sidebar + top bar around every signed-in page. Links come from each module's `nav`,
 * grouped into sections by `group`. You should not need to edit this file for module work.
 */
export function AppLayout() {
  const user = useCurrentUser()
  const { pathname } = useLocation()
  const sections = sectionsFor(user)
  const links = sections.flatMap((g) => g.items)
  // A page inside another page, such as one course, shows the name of its parent.
  const current = links.find((l) => l.to === pathname) ?? links.find((l) => pathname.startsWith(`${l.to}/`))

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('learnx:sidebar') === 'collapsed')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [openedAt, setOpenedAt] = useState(pathname)

  // Close the mobile menu after moving to another page.
  if (openedAt !== pathname) {
    setOpenedAt(pathname)
    setMobileOpen(false)
  }

  useEffect(() => {
    localStorage.setItem('learnx:sidebar', collapsed ? 'collapsed' : 'open')
  }, [collapsed])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const locked = user.mustChangePassword

  return (
    <div className={`app ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <SideBar
        user={user}
        locked={locked}
        sections={sections}
        collapsed={collapsed}
        pathname={pathname}
        setCollapsed={setCollapsed}
      />
      {mobileOpen ? (
        <div className="overlay" style={{ zIndex: 15 }} onClick={() => setMobileOpen(false)} />
      ) : null}

      <div className="main">
        <TopBar
          setMobileOpen={setMobileOpen}
          current={current}
          locked={locked}
          setPaletteOpen={setPaletteOpen}
        />
        <main className="content">
          {/* Each page fades in when you open it. A new account also gets a fresh page. */}
          <motion.div
            key={`${user.id}:${pathname}`}
            style={{ display: 'grid', gap: '1.25rem', alignContent: 'start' }}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} links={links} />
    </div>
  )
}
