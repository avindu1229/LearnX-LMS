import { Link } from 'react-router'
import { Loader } from '../../../components/Loader'
import { formatDateTime } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { notificationsApi } from '../api/notificationsApi'

/** The small window under the bell: the 5 newest notifications. */
export function BellMenu({ onClose }: { onClose: () => void }) {
  const state = useApi(() => notificationsApi.notifications(), [])
  const open = (id: number, isRead: boolean) => {
    // A failed "read" is not important here: the notification just stays unread.
    if (!isRead) notificationsApi.markRead(id).catch(() => {})
    onClose()
  }
  return (
    <div className="dropdown bell-menu">
      <div className="dropdown-head">
        <strong>Notifications</strong>
      </div>
      <Loader state={state}>
        {({ items }) =>
          items.length === 0 ? (
            <p className="muted bell-empty">You're all caught up</p>
          ) : (
            items.slice(0, 5).map((n) => (
              <Link
                key={n.id}
                to={n.link ?? '/notifications'}
                className={n.isRead ? 'bell-item' : 'bell-item unread'}
                onClick={() => open(n.id, n.isRead)}
              >
                <strong>{n.title}</strong>
                <span>{n.message}</span>
                <small>{formatDateTime(n.createdAt)}</small>
              </Link>
            ))
          )
        }
      </Loader>
      <hr />
      <Link to="/notifications" onClick={onClose}>
        See all notifications
      </Link>
    </div>
  )
}
