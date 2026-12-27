import { useState } from 'react'
import { useCurrentUser } from '../../../app/AuthContext'
import { Badge } from '../../../components/Badge'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { reviewApi } from '../api/reviewApi'
import { PaymentHistory } from '../payments/PaymentHistory'
import { PaymentDetails } from './PaymentDetails'
import { ReviewButtons } from './ReviewButtons'
import { SlipPlace } from './SlipPlace'
import { useReviewPayment } from './useReviewPayment'

/** One payment with its slip, ready to approve or reject. */
export function PaymentReview({ id, onDone }: { id: number; onDone: () => void }) {
  const who = useCurrentUser().role === 'admin' ? 'admin' : 'lecturer'
  const state = useApi(() => reviewApi.payment(who, id), [who, id])
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState<'' | 'approve' | 'reject'>('')
  const { act } = useReviewPayment(setBusy, who, id, reason, onDone)
  return (
    <Loader state={state}>
      {({ payment: p, history }) => (
        <div className="stack">
          <div className="row-between">
            <strong>
              {p.student?.fullName}{' '}
              {p.student?.studentNumber ? <span className="muted">({p.student.studentNumber})</span> : null}
            </strong>
            <Badge value={p.status} />
          </div>
          <PaymentDetails payment={p} />
          <SlipPlace payment={p} />
          {history.length ? <PaymentHistory history={history} /> : null}
          {p.status === 'PENDING' || p.status === 'AWAITING_SLIP' ? (
            <ReviewButtons
              canReject={p.status === 'PENDING'}
              reason={reason}
              setReason={setReason}
              act={act}
              busy={busy}
            />
          ) : null}
        </div>
      )}
    </Loader>
  )
}
