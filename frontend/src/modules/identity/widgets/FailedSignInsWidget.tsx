import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { formatDateTime } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { usersApi } from '../api/usersApi'

/** Dashboard card: wrong passwords today. */
export function FailedSignInsWidget() {
  const state = useApi(() => usersApi.activity({ type: 'LOGIN_FAILED', page: 1 }), [])
  return (
    <Card
      title="Recent failed sign-ins"
      icon={ShieldAlert}
      actions={<Link to="/admin/activity?type=LOGIN_FAILED">See all</Link>}
    >
      <Loader state={state}>
        {(data) =>
          data.items.length === 0 ? (
            <EmptyState title="No failed sign-ins" icon={ShieldCheck} />
          ) : (
            <ul className="list">
              {data.items.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <span>
                    {a.userName ?? 'Unknown email'} <span className="muted">· {a.ipAddress ?? '—'}</span>
                  </span>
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
