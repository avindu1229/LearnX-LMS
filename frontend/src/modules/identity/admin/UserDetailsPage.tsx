import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import type { AccountStatus } from '../../../app/types'
import { Alert, Badge, Button, Card, Loader, PageHeader, TextField } from '../../../components/ui'
import { formatDate } from '../../../lib/format'
import { errorMessage, useApi } from '../../../lib/useApi'
import { identityApi, type Profile } from '../api'
import { ActivityTable } from '../components/ActivityTable'

// Same rules as the backend's AdminController.Transitions.
const actions: Record<
  AccountStatus,
  { to: AccountStatus; label: string; variant: 'primary' | 'secondary' | 'danger' }[]
> = {
  ACTIVE: [
    { to: 'SUSPENDED', label: 'Suspend', variant: 'secondary' },
    { to: 'DEACTIVATED', label: 'Deactivate', variant: 'danger' },
  ],
  SUSPENDED: [
    { to: 'ACTIVE', label: 'Reactivate', variant: 'primary' },
    { to: 'DEACTIVATED', label: 'Deactivate', variant: 'danger' },
  ],
  DEACTIVATED: [{ to: 'ACTIVE', label: 'Reactivate', variant: 'primary' }],
  PENDING: [],
}

export function UserDetailsPage() {
  const id = Number(useParams().id)
  const state = useApi(() => identityApi.user(id), [id])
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
            <Card title="Recent activity" actions={<Link to={`/admin/activity?userId=${id}`}>See all</Link>}>
              <ActivityTable items={data.recentActivity} />
            </Card>
          </>
        )}
      </Loader>
    </>
  )
}

function ProfileCard({ profile: p }: { profile: Profile }) {
  return (
    <Card title={p.fullName}>
      <dl className="details">
        <dt>Email</dt>
        <dd>{p.email}</dd>
        <dt>Role</dt>
        <dd>
          <Badge value={p.role} />
        </dd>
        <dt>Status</dt>
        <dd>
          <Badge value={p.status} />
        </dd>
        {p.studentNumber ? (
          <>
            <dt>Student number</dt>
            <dd>{p.studentNumber}</dd>
          </>
        ) : null}
        {p.institution ? (
          <>
            <dt>Institution</dt>
            <dd>{p.institution}</dd>
          </>
        ) : null}
        {p.lecturerNumber ? (
          <>
            <dt>Lecturer ID</dt>
            <dd>{p.lecturerNumber}</dd>
          </>
        ) : null}
        {p.department ? (
          <>
            <dt>Department</dt>
            <dd>{p.department}</dd>
          </>
        ) : null}
        {p.qualification ? (
          <>
            <dt>Qualification</dt>
            <dd>{p.qualification}</dd>
          </>
        ) : null}
        {p.approvalStatus ? (
          <>
            <dt>Approval</dt>
            <dd>
              <Badge value={p.approvalStatus} />
            </dd>
          </>
        ) : null}
        <dt>Joined</dt>
        <dd>{formatDate(p.createdAt)}</dd>
      </dl>
    </Card>
  )
}

function ActionsCard({ profile, onChanged }: { profile: Profile; onChanged: () => void }) {
  const me = useCurrentUser()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const run = async (key: string, action: () => Promise<unknown>) => {
    setBusy(key)
    setError(null)
    try {
      await action()
      setReason('')
      onChanged()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  if (profile.id === me.id)
    return (
      <Card title="Account actions">
        <p className="muted">You cannot change the status of your own account.</p>
      </Card>
    )

  const pendingLecturer = profile.role === 'lecturer' && profile.approvalStatus === 'PENDING'

  return (
    <Card title="Account actions">
      <div className="form">
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          label="Reason (saved in the activity log)"
          name="reason"
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
          {pendingLecturer ? (
            <>
              <Button
                loading={busy === 'approve'}
                onClick={() => run('approve', () => identityApi.reviewLecturer(profile.id, true, reason))}
              >
                Approve lecturer
              </Button>
              <Button
                variant="danger"
                loading={busy === 'reject'}
                onClick={() => run('reject', () => identityApi.reviewLecturer(profile.id, false, reason))}
              >
                Reject
              </Button>
            </>
          ) : (
            actions[profile.status].map((a) => (
              <Button
                key={a.to}
                variant={a.variant}
                loading={busy === a.to}
                onClick={() => run(a.to, () => identityApi.changeStatus(profile.id, a.to, reason))}
              >
                {a.label}
              </Button>
            ))
          )}
        </div>
        <p className="muted">
          Suspended and deactivated users are signed out immediately and cannot use the system.
        </p>
      </div>
    </Card>
  )
}
