import { CheckCheck } from 'lucide-react'
import { EmptyState } from '../../../components/Messages'
import { formatDate } from '../../../lib/format'
import type { Notification } from '../api/notificationsApi'
import { NotificationList } from './NotificationList'

/** "Today", "Yesterday", or the date. */
function dayName(iso: string) {
  const day = formatDate(iso)
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  if (day === formatDate(new Date().toISOString())) return 'Today'
  return day === formatDate(yesterday.toISOString()) ? 'Yesterday' : day
}

/** The notifications under the day they came. The server sends them newest first. */
export function NotificationDays({
  items,
  onRead,
  onDelete,
}: {
  items: Notification[]
  onRead: (id: number) => void
  onDelete: (id: number) => void
}) {
  if (items.length === 0) return <EmptyState title="You're all caught up" icon={CheckCheck} />
  const days = [...new Set(items.map((n) => dayName(n.createdAt)))]
  return (
    <div className="stack">
      {days.map((day) => (
        <section key={day}>
          <h3>{day}</h3>
          <NotificationList
            items={items.filter((n) => dayName(n.createdAt) === day)}
            onRead={onRead}
            onDelete={onDelete}
          />
        </section>
      ))}
    </div>
  )
}
