import { Check, CheckCheck, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/Messages'
import { formatDateTime } from '../../../lib/format'
import { categoryLabel, type Notification } from '../api/notificationsApi'

/** One page of notifications. Click one to open it. */
export function NotificationList({
  items,
  onRead,
  onDelete,
}: {
  items: Notification[]
  onRead: (id: number) => void
  onDelete?: (id: number) => void
}) {
  if (items.length === 0) return <EmptyState title="You're all caught up" icon={CheckCheck} />
  return (
    <ul className="list">
      {items.map((n) => (
        <li key={n.id} className={n.isRead ? undefined : 'unread'}>
          <div className="list-main">
            <span className="row">
              <Badge
                value={n.category === 'SECURITY' ? 'REJECTED' : n.isRead ? 'CLOSED' : 'SCHEDULED'}
                label={categoryLabel[n.category] ?? n.category}
              />
              <strong>{n.title}</strong>
            </span>
            <p className="muted">{n.message}</p>
            <small className="muted">{formatDateTime(n.createdAt)}</small>
          </div>
          <div className="page-actions">
            {n.link ? (
              <Link to={n.link} onClick={() => !n.isRead && onRead(n.id)}>
                Open
              </Link>
            ) : null}
            {n.isRead ? null : (
              <Button variant="ghost" className="btn-sm" title="Mark as read" onClick={() => onRead(n.id)}>
                <Check size={14} />
                Read
              </Button>
            )}
            {onDelete ? (
              <Button
                variant="ghost"
                className="btn-sm"
                title="Delete"
                aria-label="Delete"
                onClick={() => onDelete(n.id)}
              >
                <Trash2 size={14} />
              </Button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}
