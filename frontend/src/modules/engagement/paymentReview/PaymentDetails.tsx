import { formatDate, formatLkr, formatMonth, humanize } from '../../../lib/format'
import type { Payment } from '../api/paymentsApi'

/** Who paid, how much and when. */
export function PaymentDetails({ payment }: { payment: Payment }) {
  return (
    <div className="table-wrap">
      <table>
        <tbody>
          <tr>
            <th>Reference</th>
            <td>{payment.reference}</td>
          </tr>
          <tr>
            <th>Amount due</th>
            <td>{formatLkr(payment.amount)}</td>
          </tr>
          {payment.paymentDate ? (
            <tr>
              <th>Paid on</th>
              <td>
                {formatDate(payment.paymentDate)}, {humanize(payment.paymentMethod ?? '')}
              </td>
            </tr>
          ) : null}
          <tr>
            <th>Opens</th>
            <td>
              {payment.registrations.map((r) => `${r.courseTitle} (${formatMonth(r.period)})`).join(', ')}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
