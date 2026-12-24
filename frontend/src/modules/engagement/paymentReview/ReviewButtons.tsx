import { BadgeCheck, XCircle } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { TextArea } from '../../../components/FormFields'

/** What ReviewButtons needs. */
type ReviewButtonsProps = {
  /** Without a slip there is nothing to reject. */
  canReject: boolean
  reason: string
  setReason: Dispatch<SetStateAction<string>>
  act: (kind: 'approve' | 'reject') => Promise<void>
  busy: '' | 'approve' | 'reject'
}

/** Activate the paid months, or reject the slip with a reason. */
export function ReviewButtons({ canReject, reason, setReason, act, busy }: ReviewButtonsProps) {
  return (
    <>
      <div className="row">
        <Button onClick={() => act('approve')} loading={busy === 'approve'}>
          <BadgeCheck size={16} />
          Payment is correct, activate
        </Button>
      </div>
      {canReject ? (
        <>
          <TextArea
            label="Something is wrong? Tell the student why"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            rows={2}
          />
          <div className="row">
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
      ) : null}
    </>
  )
}
