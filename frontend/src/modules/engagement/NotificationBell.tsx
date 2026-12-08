import { Bell } from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useLocation } from 'react-router'
import { useApi } from '../../lib/useApi'
import { engagementApi } from './api'

/** The bell in the top bar. Re-checks whenever the page changes. */
export function NotificationBell() {
  const { pathname } = useLocation()
  const { data } = useApi(engagementApi.notifications, [pathname])
  const unread = data?.unread ?? 0
  return (
    <Link to="/notifications" className="icon-btn bell" aria-label={`Notifications (${unread} unread)`}>
      <Bell size={19} />
      {unread > 0 ? (
        <motion.span key={unread} className="bell-count" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}>
          {unread > 9 ? '9+' : unread}
        </motion.span>
      ) : null}
    </Link>
  )
}
