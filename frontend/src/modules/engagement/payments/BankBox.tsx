import { formatLkr } from '../../../lib/format'
import type { Bank } from '../api/paymentsApi'

/** The bank account, the amount and the reference. */
export function BankBox({ bank, reference, amount }: { bank: Bank; reference: string; amount: number }) {
  return (
    <div className="stack-sm">
      <p>
        Transfer <strong>{formatLkr(amount)}</strong> to this account and write the reference{' '}
        <strong>{reference}</strong> in the transfer note.
      </p>
      <div className="table-wrap">
        <table>
          <tbody>
            <tr>
              <th>Bank</th>
              <td>{bank.bankName}</td>
            </tr>
            <tr>
              <th>Branch</th>
              <td>{bank.branch}</td>
            </tr>
            <tr>
              <th>Account name</th>
              <td>{bank.accountName}</td>
            </tr>
            <tr>
              <th>Account number</th>
              <td>{bank.accountNumber}</td>
            </tr>
            <tr>
              <th>Reference</th>
              <td>
                <strong>{reference}</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="muted">
        Then upload your payment slip on the My payments page. An admin checks it, and the course opens when
        it is approved.
      </p>
    </div>
  )
}
