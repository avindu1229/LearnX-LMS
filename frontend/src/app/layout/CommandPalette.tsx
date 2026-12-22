import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import type { NavItem } from '../types'
import { SearchBox } from './SearchBox'
import { SearchResults } from './SearchResults'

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
            <SearchBox text={text} onKey={onKey} setText={setText} setActive={setActive} />
            <SearchResults results={results} text={text} active={active} setActive={setActive} go={go} />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
