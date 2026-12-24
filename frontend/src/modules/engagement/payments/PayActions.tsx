import { Landmark } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Modal } from '../../../components/Modal'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Bank, type Payment, paymentsApi } from '../api/paymentsApi'
import { HowToPay } from './HowToPay'
import { WhatsAppSlipButton } from './WhatsAppSlipButton'

/** What the student can do now: pay and send the slip, open WhatsApp again, or cancel. */
export function PayActions({ p, bank, onChange }: { p: Payment; bank: Bank; onChange: () => void }) {
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  const cancel = async () => {
    try {
      await paymentsApi.cancel(p.id)
      notify.success('Order cancelled')
    } catch (e) {
      notify.error(errorMessage(e))
    }
    setAsking(false)
    onChange()
  }
  // The student may have closed WhatsApp without sending the photo.
  if (p.status === 'PENDING' && p.slipChannel === 'WHATSAPP' && bank.whatsappNumber)
    return <WhatsAppSlipButton payment={p} number={bank.whatsappNumber} />
  if (p.status !== 'AWAITING_SLIP' && p.status !== 'REJECTED') return null
  const close = () => {
    setOpen(false)
    onChange()
  }
  return (
    <div className="row">
      <Button onClick={() => setOpen(true)}>
        <Landmark size={16} />
        Pay and send slip
      </Button>
      <Button variant="ghost" onClick={() => setAsking(true)}>
        Cancel order
      </Button>
      <Modal open={open} wide title="Pay to open your month" onClose={close}>
        <HowToPay payment={p} bank={bank} />
      </Modal>
      <Modal open={asking} title={`Cancel ${p.reference}?`} onClose={() => setAsking(false)}>
        <p>Cancel only if you have not paid. You can enrol again later.</p>
        <div className="row">
          <Button variant="danger" onClick={cancel}>
            Yes, cancel
          </Button>
          <Button variant="secondary" onClick={() => setAsking(false)}>
            Keep it
          </Button>
        </div>
      </Modal>
    </div>
  )
}
