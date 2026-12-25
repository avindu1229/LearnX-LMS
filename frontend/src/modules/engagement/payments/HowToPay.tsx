import { Upload } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Alert } from '../../../components/Messages'
import { formatMonth } from '../../../lib/format'
import type { Bank, Payment } from '../api/paymentsApi'
import { BankBox } from './BankBox'
import { SlipForm } from './SlipForm'
import { WhatsAppSlipButton } from './WhatsAppSlipButton'

/** How to pay, in three steps: pay, send the slip, wait for the admin. */
export function HowToPay({ payment, bank, onSent }: { payment: Payment; bank: Bank; onSent?: () => void }) {
  const [uploading, setUploading] = useState(false)
  const [sent, setSent] = useState(false)
  const done = () => {
    setUploading(false)
    setSent(true)
    onSent?.()
  }
  return (
    <ol className="pay-steps">
      <li>
        <h3>Pay to the bank account</h3>
        <p className="muted">
          For {payment.registrations.map((r) => `${r.courseTitle}, ${formatMonth(r.period)}`).join(' and ')}
        </p>
        <BankBox bank={bank} reference={payment.reference} amount={payment.amount} />
      </li>
      <li>
        <h3>Send your payment slip</h3>
        {bank.whatsappNumber ? (
          <p>WhatsApp opens with your message ready. Add the photo of your slip there, then press send.</p>
        ) : null}
        <div className="row">
          {bank.whatsappNumber ? (
            <WhatsAppSlipButton payment={payment} number={bank.whatsappNumber} onSent={done} />
          ) : null}
          <Button type="button" variant="secondary" onClick={() => setUploading(!uploading)}>
            <Upload size={16} />
            Upload it here
          </Button>
        </div>
        {uploading ? <SlipForm payment={payment} onDone={done} /> : null}
      </li>
      <li>
        <h3>The admin opens your month</h3>
        {sent ? (
          <Alert kind="success">Thank you. We tell you here when the admin has checked your slip.</Alert>
        ) : (
          <p className="muted">You get a message in LearnX. You can find this order again in My payments.</p>
        )}
      </li>
    </ol>
  )
}
