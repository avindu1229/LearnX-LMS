import { formatDateTime, humanize } from '../../../lib/format'
import type { PaymentStep } from '../api/paymentsApi'

/** What happened with this payment, oldest first. */
export function PaymentHistory({ history }: { history: PaymentStep[] }) {
  return (
    <ul className="list">
      {history.map((h, i) => (
        <li key={i}>
          <div className="list-main">
            <strong>{humanize(h.action).replace('whatsapp', 'WhatsApp')}</strong>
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
