import { Download, Receipt } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { formatLkr, formatMonth } from '../../../lib/format'
import { type Bank, type Payment, paymentsApi } from '../api/paymentsApi'
import { PayActions } from './PayActions'
import { PaymentMessage } from './PaymentMessage'

/** One of my payments, with its status and slips. */
export function PaymentCard({ p, bank, onChange }: { p: Payment; bank: Bank | null; onChange: () => void }) {
  return (
    <Card
      title={
        <>
          <Link to={`/student/payments/${p.id}`}>{p.reference}</Link>{' '}
          <Badge
            value={p.status}
            label={p.status === 'AWAITING_SLIP' ? 'Waiting for your slip' : undefined}
          />
        </>
      }
      icon={Receipt}
      actions={<strong>{formatLkr(p.amount)}</strong>}
    >
      <ul className="list">
        {p.registrations.map((r) => (
          <li key={r.id}>
            <div className="list-main">
              <strong>{r.courseTitle}</strong>
              <small className="muted">{formatMonth(r.period)}</small>
            </div>
            <Badge value={r.status} />
          </li>
        ))}
      </ul>
      <PaymentMessage p={p} />
      {p.slips.length ? (
        <p className="row">
          {p.slips.map((s) => (
            <a key={s.id} href={paymentsApi.slipUrl(p.id, s.id)} target="_blank" rel="noreferrer">
              <Download size={14} /> {s.fileName}
            </a>
          ))}
        </p>
      ) : null}
      {bank ? <PayActions p={p} bank={bank} onChange={onChange} /> : null}
    </Card>
  )
}
