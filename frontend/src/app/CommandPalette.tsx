import { AnimatePresence, motion } from 'motion/react'
import { CornerDownLeft, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import type { NavItem } from './types'

/**
 * Quick search (Ctrl+K / ⌘K): type a few letters of a page name and press Enter to open it.
 * It lists every sidebar link the signed-in user can see, so new module pages appear automatically.
 */
export function CommandPalette({
  open,
  onClose,
  links,
}: {
  open: boolean
  onClose: () => void
  links: NavItem[]
}) {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)

  const results = useMemo(() => {
    const q = text.trim().toLowerCase()
    return q
      ? links.filter((l) => l.label.toLowerCase().includes(q) || (l.group ?? '').toLowerCase().includes(q))
      : links
  }, [text, links])

  const close = () => {
    setText('')
    setActive(0)
    onClose()
  }

  const go = (item?: NavItem) => {
    if (!item) return
    navigate(item.to)
    close()
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, results.length - 1))
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    }
    if (e.key === 'Enter') go(results[active])
    if (e.key === 'Escape') close()
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="overlay"
          onMouseDown={close}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="palette"
            role="dialog"
            aria-label="Quick search"
            onMouseDown={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
          >
            <div className="palette-input">
              <Search size={18} />
              <input
                autoFocus
                placeholder="Search pages…"
                value={text}
                onKeyDown={onKey}
                onChange={(e) => {
                  setText(e.target.value)
                  setActive(0)
                }}
                aria-label="Search pages"
              />
              <kbd>Esc</kbd>
            </div>
            <ul role="listbox">
              {results.length === 0 ? (
                <li className="muted" style={{ padding: '0.8rem' }}>
                  No pages match “{text}”.
                </li>
              ) : null}
              {results.map((item, i) => {
                const Icon = item.icon
                return (
                  <li key={item.to}>
                    <button
                      role="option"
                      aria-selected={i === active}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(item)}
                    >
                      {Icon ? <Icon size={17} /> : null}
                      {item.label}
                      <small>{i === active ? <CornerDownLeft size={14} /> : item.group}</small>
                    </button>
                  </li>
                )
              })}
            </ul>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
