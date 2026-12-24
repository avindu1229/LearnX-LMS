import type { Dispatch, SetStateAction } from 'react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { formatDateTime, formatLkr, formatMonth } from '../../../lib/format'
import type { Paged } from '../../courses/api/sharedTypes'
import type { Payment } from '../api/paymentsApi'

/** One page of payments. */
export function PaymentTable({
  data,
  setOpenId,
}: {
  data: Paged<Payment>
  setOpenId: Dispatch<SetStateAction<number>>
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Reference</th>
            <th>Student</th>
            <th>Course and month</th>
            <th>Amount</th>
            <th>Submitted</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {data.items.map((p) => (
            <PaymentRow key={p.id} payment={p} setOpenId={setOpenId} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** One payment in the list. */
function PaymentRow({
  payment,
  setOpenId,
}: {
  payment: Payment
  setOpenId: Dispatch<SetStateAction<number>>
}) {
  return (
    <tr>
      <td>{payment.reference}</td>
      <td>
        {payment.student?.fullName}
        <br />
        <small className="muted">{payment.student?.studentNumber}</small>
      </td>
      <td>
        {payment.registrations.map((r) => (
          <div key={r.id}>
            {r.courseTitle}, {formatMonth(r.period)}
          </div>
        ))}
      </td>
      <td>{formatLkr(payment.amount)}</td>
      <td>{payment.submittedAt ? formatDateTime(payment.submittedAt) : '-'}</td>
      <td>
        <Badge value={payment.status} />
        {payment.slipChannel === 'WHATSAPP' && payment.status === 'PENDING' ? (
          <small className="muted"> WhatsApp</small>
        ) : null}
      </td>
      <td>
        <Button variant="secondary" className="btn-sm" onClick={() => setOpenId(payment.id)}>
          Review
        </Button>
      </td>
    </tr>
  )
}
