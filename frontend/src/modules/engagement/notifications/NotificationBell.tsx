import { Bell } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { notificationsApi } from '../api/notificationsApi'

/** The bell in the top bar. Checks the unread count when the page changes and every 60 seconds. */
export function NotificationBell() {
  const { pathname } = useLocation()
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    let alive = true
    const load = () =>
      notificationsApi
        .unreadCount()
        .then((r) => {
          if (alive) setUnread(r.unread)
        })
        .catch(() => {})
    load()
    const t = window.setInterval(load, 60_000)
    return () => {
      alive = false
      window.clearInterval(t)
    }
  }, [pathname])
  return (
    <Link to="/notifications" className="icon-btn bell" aria-label={`Notifications (${unread} unread)`}>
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
    </Link>
  )
}
