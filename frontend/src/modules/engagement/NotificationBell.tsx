import { Link, useLocation } from 'react-router'
import { useApi } from '../../lib/useApi'
import { engagementApi } from './api'

/** The bell in the top bar. Re-checks whenever the page changes. */
export function NotificationBell() {
  const { pathname } = useLocation()
  const { data } = useApi(engagementApi.notifications, [pathname])
  const unread = data?.unread ?? 0
  return (
    <Link to="/notifications" className="btn btn-ghost bell" aria-label={`Notifications (${unread} unread)`}>
      🔔{unread > 0 ? <span className="bell-count">{unread > 9 ? '9+' : unread}</span> : null}
    </Link>
  )
}
