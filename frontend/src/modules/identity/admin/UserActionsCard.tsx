import { useState } from 'react'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { errorMessage } from '../../../lib/useApi'
import type { Profile } from '../api/profileApi'
import { usersApi } from '../api/usersApi'
import { actionsFor, needsApproval, whyLocked } from './accountActions'
import { LecturerReviewButtons } from './LecturerReviewButtons'

/** Approve, activate, suspend or deactivate the account. */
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

  const locked = whyLocked(profile, me)
  if (locked)
    return (
      <Card title="Account actions">
        <p className="muted">{locked}</p>
      </Card>
    )

  const review = needsApproval(profile)
  return (
    <Card title="Account actions">
      <div className="form">
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          label="Reason"
          name="reason"
          hint={
            review
              ? 'Needed to reject. The lecturer gets this text by email.'
              : 'Optional. Saved in the activity log.'
          }
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
          {review ? (
            <LecturerReviewButtons
              approvalStatus={profile.approvalStatus}
              reason={reason}
              busy={busy}
              onReview={(approve) =>
                run(approve ? 'approve' : 'reject', () => usersApi.reviewLecturer(profile.id, approve, reason))
              }
            />
          ) : null}
          {actionsFor(profile).map((a) => (
            <Button
              key={a.to}
              variant={a.variant}
              loading={busy === a.to}
              onClick={() => run(a.to, () => usersApi.changeStatus(profile.id, a.to, reason))}
            >
              {a.label}
            </Button>
          ))}
        </div>
        <p className="muted">
          Suspended and deactivated users are signed out immediately and cannot use the system.
        </p>
      </div>
    </Card>
  )
}
