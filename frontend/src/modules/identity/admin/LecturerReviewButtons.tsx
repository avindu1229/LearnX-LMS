import { Button } from '../../../components/Button'
import type { Profile } from '../api/profileApi'

/** What LecturerReviewButtons needs. */
type LecturerReviewButtonsProps = {
  approvalStatus: Profile['approvalStatus']
  reason: string
  busy: string | null
  onReview: (approve: boolean) => void
}

/** Approve or reject a lecturer. A rejected lecturer can still be approved later. */
export function LecturerReviewButtons({ approvalStatus, reason, busy, onReview }: LecturerReviewButtonsProps) {
  return (
    <>
      <Button loading={busy === 'approve'} onClick={() => onReview(true)}>
        Approve lecturer
      </Button>
      {approvalStatus === 'PENDING' ? (
        <Button
          variant="danger"
          loading={busy === 'reject'}
          disabled={!reason.trim()}
          title={reason.trim() ? undefined : 'Write a reason first'}
          onClick={() => onReview(false)}
        >
          Reject
        </Button>
      ) : null}
    </>
  )
}
