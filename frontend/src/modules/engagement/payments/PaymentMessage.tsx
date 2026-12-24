import { Alert } from '../../../components/Messages'
import { formatDate, formatDateTime } from '../../../lib/format'
import type { Payment } from '../api/paymentsApi'

/** What the status of the payment means for the student. */
export function PaymentMessage({ p }: { p: Payment }) {
  const sentAt = p.submittedAt ? formatDateTime(p.submittedAt) : ''
  if (p.status === 'REJECTED')
    return <Alert>Rejected: {p.rejectionReason ?? 'no reason given'}. Please send a correct slip.</Alert>
  if (p.status === 'PENDING')
    return (
      <Alert kind="info">
        {p.slipChannel === 'WHATSAPP'
          ? `You opened WhatsApp to send the slip ${sentAt}. The admin checks it there. Not sent yet? Open WhatsApp again.`
          : `Slip received ${sentAt}. An admin is checking it.`}
      </Alert>
    )
  if (p.status === 'APPROVED')
    return (
      <Alert kind="success">
        Approved{p.verifiedAt ? ` on ${formatDate(p.verifiedAt)}` : ''}. Your months are open.
      </Alert>
    )
  return null
}
