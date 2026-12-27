import { Bell } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { BellMenu } from './BellMenu'
import { useUnreadCount } from './useUnreadCount'

/** The bell in the top bar, with the unread count. A click shows the newest notifications. */
export function NotificationBell() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const unread = useUnreadCount(`${pathname} ${open}`)
  const ref = useRef<HTMLDivElement>(null)

  // A click next to the menu, or the Escape key, closes it.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="bell">
      <button
        className="icon-btn"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Notifications (${unread} unread)`}
      >
        <Bell size={19} />
        {unread > 0 ? (
          <motion.span
            key={unread}
            className="bell-count"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 18 }}
          >
            {unread > 9 ? '9+' : unread}
          </motion.span>
        ) : null}
      </button>
      {open ? <BellMenu onClose={() => setOpen(false)} /> : null}
    </div>
  )
}
