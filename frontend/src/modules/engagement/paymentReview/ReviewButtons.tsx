import { BadgeCheck, XCircle } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { TextArea } from '../../../components/FormFields'

/** What ReviewButtons needs. */
type ReviewButtonsProps = {
  reason: string
  setReason: Dispatch<SetStateAction<string>>
  act: (kind: 'approve' | 'reject') => Promise<void>
  busy: '' | 'approve' | 'reject'
}

/** Approve the payment, or reject it with a reason. */
export function ReviewButtons({ reason, setReason, act, busy }: ReviewButtonsProps) {
  return (
    <>
      <TextArea
        label="Reason (needed to reject)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={500}
        rows={2}
      />
      <div className="row">
        <Button onClick={() => act('approve')} loading={busy === 'approve'}>
          <BadgeCheck size={16} />
          Approve
        </Button>
        <Button
          variant="danger"
          onClick={() => act('reject')}
          loading={busy === 'reject'}
          disabled={reason.trim().length < 5}
        >
          <XCircle size={16} />
          Reject
        </Button>
      </div>
    </>
  )
}
