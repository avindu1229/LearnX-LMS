import { UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { formatDate } from '../../../lib/format'
import { errorMessage } from '../../../lib/useApi'
import type { Profile } from '../api/profileApi'
import { usersApi } from '../api/usersApi'
import { LecturerDetailsList } from './LecturerDetailsList'
import { LecturerReviewButtons } from './LecturerReviewButtons'

/** What ApplicationCard needs. */
type ApplicationCardProps = { lecturer: Profile; onReviewed: (message: string) => void }

/** One lecturer application: the details, and the buttons to approve or reject it. */
export function ApplicationCard({ lecturer, onReviewed }: ApplicationCardProps) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const review = async (approve: boolean) => {
    setBusy(approve ? 'approve' : 'reject')
    setError(null)
    try {
      await usersApi.reviewLecturer(lecturer.id, approve, reason)
      onReviewed(`${lecturer.fullName} was ${approve ? 'approved and can sign in now' : 'rejected'}.`)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(null)
    }
  }

  return (
    <Card
      title={lecturer.fullName}
      icon={UserRound}
      actions={<Link to={`/admin/users/${lecturer.id}`}>View account</Link>}
    >
      <div className="form">
        <p className="muted">
          {lecturer.email} · {lecturer.phone ?? 'No phone'} · Applied {formatDate(lecturer.createdAt)}
        </p>
        <LecturerDetailsList profile={lecturer} />
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          id={`reason-${lecturer.id}`}
          label="Reason"
          name="reason"
          hint="Needed to reject. The lecturer gets this text by email."
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
          <LecturerReviewButtons
            approvalStatus={lecturer.approvalStatus}
            reason={reason}
            busy={busy}
            onReview={review}
          />
        </div>
      </div>
    </Card>
  )
}
