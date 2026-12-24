import { MessageCircle } from 'lucide-react'
import { useCurrentUser } from '../../../app/AuthContext'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Payment, paymentsApi } from '../api/paymentsApi'
import { slipMessage, whatsAppLink } from './whatsAppLink'

/** Opens the admin's WhatsApp with a ready message, and tells LearnX that the slip is on its way. */
export function WhatsAppSlipButton({
  payment,
  number,
  onSent,
}: {
  payment: Payment
  number: string
  onSent?: () => void
}) {
  const me = useCurrentUser()
  const tellLearnX = async () => {
    try {
      await paymentsApi.slipOnWhatsApp(payment.id)
      onSent?.()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <a
      className="btn btn-whatsapp"
      href={whatsAppLink(number, slipMessage(payment, me.fullName))}
      target="_blank"
      rel="noreferrer"
      onClick={tellLearnX}
    >
      <MessageCircle size={17} />
      Send slip on WhatsApp
    </a>
  )
}
