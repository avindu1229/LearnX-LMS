import { Download, MessageCircle } from 'lucide-react'
import { Alert } from '../../../components/Messages'
import { type Payment, paymentsApi } from '../api/paymentsApi'
import { whatsAppLink } from '../payments/whatsAppLink'

/** Pictures are shown at once. A PDF opens in a new tab. */
const isPicture = (slip: { fileName: string }) => /\.(png|jpe?g|webp)$/i.test(slip.fileName)

/** Where the admin finds the slip: here in LearnX, or in WhatsApp. */
export function SlipPlace({ payment: p }: { payment: Payment }) {
  const phone = p.student?.whatsapp
  return (
    <div className="stack-sm">
      {p.slips.length ? null : (
        <Alert kind="info">
          {p.slipChannel === 'WHATSAPP'
            ? `The slip is on WhatsApp. Look for the message with ${p.reference}.`
            : `The student has not sent a slip yet. If you have it on WhatsApp, check the reference ${p.reference}.`}
        </Alert>
      )}
      {p.slips.filter(isPicture).map((s) => (
        <img
          key={s.id}
          className="slip-picture"
          src={paymentsApi.slipUrl(p.id, s.id)}
          alt={`Slip ${s.fileName}`}
        />
      ))}
      <div className="row">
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
        {phone ? (
          <a
            className="btn btn-secondary btn-sm"
            href={whatsAppLink(phone, `Hello, this is LearnX about your payment ${p.reference}.`)}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle size={14} />
            Write to the student on WhatsApp
          </a>
        ) : null}
      </div>
    </div>
  )
}
