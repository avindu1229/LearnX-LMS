import { formatDate, formatLkr } from '../../../lib/format'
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
          <tr>
            <th>Method</th>
            <td>{payment.paymentMethod ?? '-'}</td>
          </tr>
          <tr>
            <th>Paid on</th>
            <td>{payment.paymentDate ? formatDate(payment.paymentDate) : '-'}</td>
          </tr>
          <tr>
            <th>Courses</th>
            <td>{payment.registrations.map((r) => `${r.courseTitle} (${r.period})`).join(', ')}</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
