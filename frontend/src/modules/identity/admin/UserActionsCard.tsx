import { useState } from 'react'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { errorMessage } from '../../../lib/useApi'
import type { Profile } from '../api/profileApi'
import { usersApi } from '../api/usersApi'
import { actions } from './accountActions'

/** Activate, suspend or deactivate the account. */
export function ActionsCard({ profile, onChanged }: { profile: Profile; onChanged: () => void }) {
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
                onClick={() => run('approve', () => usersApi.reviewLecturer(profile.id, true, reason))}
              >
                Approve lecturer
              </Button>
              <Button
                variant="danger"
                loading={busy === 'reject'}
                onClick={() => run('reject', () => usersApi.reviewLecturer(profile.id, false, reason))}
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
                onClick={() => run(a.to, () => usersApi.changeStatus(profile.id, a.to, reason))}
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
