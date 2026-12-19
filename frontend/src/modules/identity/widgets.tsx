import { Link } from 'react-router'
import { useCurrentUser } from '../../app/AuthContext'
import { Badge, Card, EmptyState, Loader, StatCard } from '../../components/ui'
import { formatDateTime, humanize } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { identityApi } from './api'

export function AccountWidget() {
  const user = useCurrentUser()
  return (
    <Card title="My account" actions={<Link to="/profile">Edit profile</Link>}>
      <dl className="details">
        <dt>Name</dt><dd>{user.fullName}</dd>
        <dt>Email</dt><dd>{user.email}</dd>
        <dt>Role</dt><dd><Badge value={user.role} /></dd>
        <dt>Status</dt><dd><Badge value={user.status} /></dd>
      </dl>
    </Card>
  )
}

export function RecentActivityWidget() {
  const state = useApi(() => identityApi.myActivity(1), [])
  return (
    <Card title="Recent security activity" actions={<Link to="/activity">See all</Link>}>
      <Loader state={state}>
        {(data) => data.items.length === 0 ? <EmptyState title="No activity yet" /> : (
          <ul className="list">
            {data.items.slice(0, 5).map((a) => (
              <li key={a.id}>
                <Badge value={a.activityType} />
                <span className="muted">{formatDateTime(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Loader>
    </Card>
  )
}

export function AdminStatsWidget() {
  const state = useApi(identityApi.stats, [])
  return (
    <Loader state={state}>
      {(s) => (
        <div className="stats">
          <StatCard label="Students" value={s.students} />
          <StatCard label="Lecturers" value={s.lecturers} tone="green" />
          <StatCard label="Courses" value={s.courses} />
          <StatCard label="Sign-ins today" value={s.loginsToday} tone="green" />
          <StatCard label="Pending lecturers" value={s.pendingLecturers} tone="amber" />
          <StatCard label="Suspended / deactivated" value={s.suspended + s.deactivated} tone="red" />
        </div>
      )}
    </Loader>
  )
}

export function FailedSignInsWidget() {
  const state = useApi(() => identityApi.activity({ type: 'LOGIN_FAILED', page: 1 }), [])
  return (
    <Card title="Recent failed sign-ins" actions={<Link to="/admin/activity?type=LOGIN_FAILED">See all</Link>}>
      <Loader state={state}>
        {(data) => data.items.length === 0 ? <EmptyState title="No failed sign-ins" /> : (
          <ul className="list">
            {data.items.slice(0, 5).map((a) => (
              <li key={a.id}>
                <span>{a.userName ?? 'Unknown email'} <span className="muted">· {a.ipAddress ?? '—'}</span></span>
                <span className="muted">{formatDateTime(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Loader>
    </Card>
  )
}

export function QuickAdminActionsWidget() {
  return (
    <Card title="Quick actions">
      <div className="form">
        <Link className="btn btn-primary" to="/admin/lecturers/new">+ Create lecturer account</Link>
        <Link className="btn btn-secondary" to="/admin/users?status=SUSPENDED">{humanize('SUSPENDED')} accounts</Link>
        <Link className="btn btn-secondary" to="/admin/activity">Security activity</Link>
      </div>
    </Card>
  )
}
