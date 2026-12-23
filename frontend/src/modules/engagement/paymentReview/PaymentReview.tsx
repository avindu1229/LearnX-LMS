import { Download } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '../../../components/Badge'
import { Loader } from '../../../components/Loader'
import { formatDateTime } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { paymentsApi } from '../api/paymentsApi'
import { PaymentDetails } from './PaymentDetails'
import { ReviewButtons } from './ReviewButtons'
import { useReviewPayment } from './useReviewPayment'

/** One payment with its slip, ready to approve or reject. */
export function PaymentReview({ id, onDone }: { id: number; onDone: () => void }) {
  const state = useApi(() => paymentsApi.adminPayment(id), [id])
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState<'' | 'approve' | 'reject'>('')
  const { act } = useReviewPayment(setBusy, id, reason, onDone)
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
          {p.slips.length ? (
            <p className="row">
              {p.slips.map((s) => (
                <a
                  key={s.id}
                  className="btn btn-secondary btn-sm"
                  href={paymentsApi.slipUrl(p.id, s.id)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download size={14} />
                  Open slip: {s.fileName}
                </a>
              ))}
            </p>
          ) : (
            <p className="muted">No slip uploaded yet.</p>
          )}
          {history.length ? <PaymentHistory history={history} /> : null}
          {p.status === 'PENDING' ? (
            <ReviewButtons reason={reason} setReason={setReason} act={act} busy={busy} />
          ) : null}
        </div>
      )}
    </Loader>
  )
}

/** What happened with this payment. */
function PaymentHistory({
  history,
}: {
  history: { action: string; by: string; at: string; reason?: string | null }[]
}) {
  return (
    <ul className="list">
      {history.map((h, i) => (
        <li key={i}>
          <div className="list-main">
            <strong>{h.action}</strong>
            <small className="muted">
              {h.by} · {formatDateTime(h.at)}
              {h.reason ? ` · ${h.reason}` : ''}
            </small>
          </div>
        </li>
      ))}
    </ul>
  )
}
