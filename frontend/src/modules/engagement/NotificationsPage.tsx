import { Bell, Check, CheckCheck } from 'lucide-react'
import { Link } from 'react-router'
import { Button, Card, EmptyState, Loader, PageHeader } from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { engagementApi, type Notification } from './api'

function NotificationList({ items, onRead }: { items: Notification[]; onRead: (id: number) => void }) {
  if (items.length === 0) return <EmptyState title="You're all caught up" icon={CheckCheck} />
  return (
    <ul className="list">
      {items.map((n) => (
        <li key={n.id} className={n.isRead ? undefined : 'unread'}>
          <div className="list-main">
            <strong>{n.title}</strong>
            <p className="muted">{n.message}</p>
            <small className="muted">{formatDateTime(n.createdAt)}</small>
          </div>
          <div className="page-actions">
            {n.link ? <Link to={n.link} onClick={() => !n.isRead && onRead(n.id)}>Open</Link> : null}
            {n.isRead ? null : <Button variant="ghost" className="btn-sm" title="Mark as read" onClick={() => onRead(n.id)}><Check size={14} />Read</Button>}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Module 5 starter page (owner: M5). */
export function NotificationsPage() {
  const state = useApi(engagementApi.notifications, [])
  const markRead = async (id: number) => { await engagementApi.markRead(id); state.reload() }
  const markAll = async () => { await engagementApi.markAllRead(); state.reload() }
  return (
    <>
      <PageHeader title="Notifications" actions={<Button variant="secondary" onClick={markAll}>Mark all as read</Button>} />
      <Card><Loader state={state}>{(data) => <NotificationList items={data.items} onRead={markRead} />}</Loader></Card>
    </>
  )
}

export function NotificationsWidget() {
  const state = useApi(engagementApi.notifications, [])
  const markRead = async (id: number) => { await engagementApi.markRead(id); state.reload() }
  return (
    <Card title="Notifications" icon={Bell} actions={<Link to="/notifications">See all</Link>}>
      <Loader state={state}>{(data) => <NotificationList items={data.items.slice(0, 4)} onRead={markRead} />}</Loader>
    </Card>
  )
}
