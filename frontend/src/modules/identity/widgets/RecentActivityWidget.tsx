import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { formatDateTime } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { profileApi } from '../api/profileApi'

/** Dashboard card: my last sign-ins and changes. */
export function RecentActivityWidget() {
  const state = useApi(() => profileApi.myActivity(1), [])
  return (
    <Card title="Recent security activity" icon={ShieldCheck} actions={<Link to="/activity">See all</Link>}>
      <Loader state={state}>
        {(data) =>
          data.items.length === 0 ? (
            <EmptyState title="No activity yet" icon={ShieldCheck} />
          ) : (
            <ul className="list">
              {data.items.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <Badge value={a.activityType} />
                  <span className="muted">{formatDateTime(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          )
        }
      </Loader>
    </Card>
  )
}
