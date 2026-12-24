import { Link, useParams } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { usersApi } from '../api/usersApi'
import { ActivityTable } from '../shared/ActivityTable'
import { LecturerDetailsCard } from './LecturerDetailsCard'
import { LecturerPasswordCard } from './LecturerPasswordCard'
import { ActionsCard } from './UserActionsCard'
import { ProfileCard } from './UserProfileCard'

/** For the admin: one account, its details and its activity. */
export function UserDetailsPage() {
  const id = Number(useParams().id)
  const state = useApi(() => usersApi.user(id), [id])
  return (
    <>
      <PageHeader
        title="User details"
        actions={
          <Link className="btn btn-secondary" to="/admin/users">
            ← All users
          </Link>
        }
      />
      <Loader state={state}>
        {(data) => (
          <>
            <div className="grid-2">
              <ProfileCard profile={data.profile} />
              <ActionsCard profile={data.profile} onChanged={state.reload} />
            </div>
            {data.profile.role === 'lecturer' ? <LecturerDetailsCard profile={data.profile} /> : null}
            {data.profile.role === 'lecturer' && data.profile.status === 'ACTIVE' ? (
              <LecturerPasswordCard key={id} lecturer={data.profile} onChanged={state.reload} />
            ) : null}
            <Card title="Recent activity" actions={<Link to={`/admin/activity?userId=${id}`}>See all</Link>}>
              <ActivityTable items={data.recentActivity} />
            </Card>
          </>
        )}
      </Loader>
    </>
  )
}
