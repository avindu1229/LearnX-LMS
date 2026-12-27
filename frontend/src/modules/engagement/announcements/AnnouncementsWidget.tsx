import { Megaphone } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { formatDate } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { announcementsApi } from '../api/announcementsApi'

/** Dashboard card: the 3 newest announcements. */
export function AnnouncementsWidget() {
  const state = useApi(() => announcementsApi.announcements(), [])
  return (
    <Card title="Announcements" icon={Megaphone} actions={<Link to="/announcements">See all</Link>}>
      <Loader state={state}>
        {({ items }) =>
          items.length === 0 ? (
            <EmptyState title="No announcements yet" icon={Megaphone} />
          ) : (
            <ul className="list">
              {items.slice(0, 3).map((a) => (
                <li key={a.id}>
                  <div className="list-main">
                    <strong>{a.title}</strong>
                    <small className="muted">
                      {a.courseTitle ?? 'Everyone'} · {formatDate(a.publishedAt)}
                    </small>
                  </div>
                  {a.priority === 'NORMAL' ? null : <Badge value={a.priority} />}
                </li>
              ))}
            </ul>
          )
        }
      </Loader>
    </Card>
  )
}
