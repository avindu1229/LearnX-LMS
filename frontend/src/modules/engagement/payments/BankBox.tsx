import { Alert } from '../../../components/Messages'
import { formatLkr } from '../../../lib/format'
import type { Bank } from '../api/paymentsApi'

/** The bank account, the amount and the reference. */
export function BankBox({ bank, reference, amount }: { bank: Bank; reference: string; amount: number }) {
  const rows = [
    ['Bank', bank.bankName],
    ['Branch', bank.branch],
    ['Account name', bank.accountName],
    ['Account number', bank.accountNumber],
  ].filter(([, value]) => value)
  return (
    <div className="stack-sm">
      {bank.accountNumber ? null : (
        <Alert kind="warning">
          The bank account is not in LearnX yet. Please ask the admin for it before you pay.
        </Alert>
      )}
      <dl className="bank-box">
        <div className="bank-main">
          <dt>Amount</dt>
          <dd>{formatLkr(amount)}</dd>
        </div>
        <div className="bank-main">
          <dt>Write this in the transfer note</dt>
          <dd>{reference}</dd>
        </div>
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
