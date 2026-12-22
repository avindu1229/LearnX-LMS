import {
  AlertTriangle,
  BookOpen,
  GraduationCap,
  LogIn,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserRound,
  Users,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router'
import { useCurrentUser } from '../../app/AuthContext'
import { Donut } from '../../components/charts'
import { Badge, Card, EmptyState, Loader, Skeleton, StatCard } from '../../components/ui'
import { formatDateTime, humanize } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { identityApi } from './api'

export function AccountWidget() {
  const user = useCurrentUser()
  return (
    <Card title="My account" icon={UserRound} actions={<Link to="/profile">Edit profile</Link>}>
      <dl className="details">
        <dt>Name</dt>
        <dd>{user.fullName}</dd>
        <dt>Email</dt>
        <dd>{user.email}</dd>
        <dt>Role</dt>
        <dd>
          <Badge value={user.role} />
        </dd>
        <dt>Status</dt>
        <dd>
          <Badge value={user.status} />
        </dd>
      </dl>
    </Card>
  )
}

export function RecentActivityWidget() {
  const state = useApi(() => identityApi.myActivity(1), [])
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

export function AdminStatsWidget() {
  const state = useApi(identityApi.stats, [])
  if (state.loading && !state.data) {
    return (
      <div className="stats">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={118} style={{ borderRadius: 16 }} />
        ))}
      </div>
    )
  }
  return (
    <Loader state={state}>
      {(s) => (
        <div className="stats">
          <StatCard label="Students" value={s.students} icon={GraduationCap} />
          <StatCard label="Lecturers" value={s.lecturers} icon={Users} tone="sky" />
          <StatCard label="Courses" value={s.courses} icon={BookOpen} tone="green" />
          <StatCard label="Sign-ins today" value={s.loginsToday} icon={LogIn} tone="green" />
          <StatCard label="Pending lecturers" value={s.pendingLecturers} icon={UserCheck} tone="amber" />
          <StatCard
            label="Suspended / deactivated"
            value={s.suspended + s.deactivated}
            icon={AlertTriangle}
            tone="red"
          />
        </div>
      )}
    </Loader>
  )
}

/** Donut of users by role, from the real /admin/stats numbers. */
export function UsersByRoleWidget() {
  const state = useApi(identityApi.stats, [])
  return (
    <Card title="Users by role" icon={Users}>
      <Loader state={state}>
        {(s) => (
          <Donut
            centerLabel="users"
            data={[
              { name: 'Students', value: s.students },
              { name: 'Lecturers', value: s.lecturers },
              { name: 'Admins', value: s.admins },
            ]}
          />
        )}
      </Loader>
    </Card>
  )
}

export function FailedSignInsWidget() {
  const state = useApi(() => identityApi.activity({ type: 'LOGIN_FAILED', page: 1 }), [])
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

export function QuickAdminActionsWidget() {
  return (
    <Card title="Quick actions" icon={Zap}>
      <div className="form">
        <Link className="btn btn-primary" to="/admin/lecturers/new">
          + Create lecturer account
        </Link>
        <Link className="btn btn-secondary" to="/admin/users?status=SUSPENDED">
          {humanize('SUSPENDED')} accounts
        </Link>
        <Link className="btn btn-secondary" to="/admin/activity">
          Security activity
        </Link>
      </div>
    </Card>
  )
}
