import { Badge } from '../../../components/Badge'
import { EmptyState } from '../../../components/Messages'
import { formatDateTime } from '../../../lib/format'
import type { Activity } from '../api/profileApi'

/** Account Activity rows. `showUser` adds the account column (admin view). */
export function ActivityTable({ items, showUser }: { items: Activity[]; showUser?: boolean }) {
  if (items.length === 0) return <EmptyState title="No activity yet" />
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>When</th>
            {showUser ? <th>Account</th> : null}
            <th>Event</th>
            <th>Details</th>
            <th>IP address</th>
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.id}>
              <td>{formatDateTime(a.createdAt)}</td>
              {showUser ? <td>{a.userName ?? <span className="muted">Unknown</span>}</td> : null}
              <td>
                <Badge value={a.activityType} />
              </td>
              <td>
                {a.description ?? ''}
                {a.actorName ? <div className="muted">by {a.actorName}</div> : null}
              </td>
              <td className="muted">{a.ipAddress ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
