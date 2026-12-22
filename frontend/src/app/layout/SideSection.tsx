import { ChevronDown } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import type { Section } from '../sections'
import { SideLink } from './SideLink'

/** One module's section in the sidebar. Click the title to fold it away; it opens again by itself when you visit one of its pages. */
export function SideSection({
  section,
  collapsed,
  pathname,
}: {
  section: Section
  collapsed: boolean
  pathname: string
}) {
  const storageKey = `learnx:nav:${section.key}`
  const [open, setOpen] = useState(() => localStorage.getItem(storageKey) !== 'closed')
  // The page you are on keeps its section open, unless you fold it yourself while on that page.
  const [foldedOn, setFoldedOn] = useState<string | null>(null)
  const hasActive = section.items.some((i) => i.to === pathname)
  const shown = collapsed || (hasActive ? foldedOn !== pathname : open)
  const toggle = () => {
    const next = !shown
    setOpen(next)
    setFoldedOn(next ? null : pathname)
    localStorage.setItem(storageKey, next ? 'open' : 'closed')
  }

  return (
    <div className="nav-group">
      <button
        className="nav-group-label"
        onClick={toggle}
        aria-expanded={shown}
        title={
          [section.hint, section.number ? `Built by the Module ${section.number} team` : null]
            .filter(Boolean)
            .join(' · ') || undefined
        }
      >
        <span className="nav-group-head">
          <span className="nav-group-title">{section.title}</span>
          {section.number ? <span className="mod-chip">M{section.number}</span> : null}
          <motion.span
            className="nav-chevron"
            animate={{ rotate: shown ? 0 : -90 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown size={14} />
          </motion.span>
        </span>
        {section.hint ? <span className="nav-group-hint">{section.hint}</span> : null}
      </button>
      <AnimatePresence initial={false}>
        {shown ? (
          <motion.div
            className="nav-group-items"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            style={{ overflow: 'hidden' }}
          >
            {section.items.map((item) => (
              <SideLink key={item.to} item={item} collapsed={collapsed} />
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
