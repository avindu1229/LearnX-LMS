import { Settings } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Modal } from '../../../components/Modal'
import { useApi } from '../../../lib/useApi'
import { paymentsApi } from '../api/paymentsApi'
import { PaymentSettingsForm } from './PaymentSettingsForm'

/** Where students pay and send the slip. The admin sees at once what is missing. */
export function PaymentSettingsCard() {
  const state = useApi(paymentsApi.bank, [])
  const [open, setOpen] = useState(false)
  const bank = state.data
  if (!bank) return null
  return (
    <Card
      title="What students see when they pay"
      icon={Settings}
      actions={
        <Button variant="secondary" className="btn-sm" onClick={() => setOpen(true)}>
          Change
        </Button>
      }
    >
      <div className="pay-settings">
        <span className={bank.whatsappNumber ? '' : 'missing'}>
          <small>WhatsApp for slips</small>
          <strong>{bank.whatsappNumber ?? 'Not set. Students can only upload slips.'}</strong>
        </span>
        <span className={bank.accountNumber ? '' : 'missing'}>
          <small>Bank account</small>
          <strong>
            {bank.accountNumber
              ? [bank.bankName, bank.accountNumber].filter(Boolean).join(' · ')
              : 'Not set. Students do not know where to pay.'}
          </strong>
        </span>
      </div>
      <Modal open={open} title="Payment details" onClose={() => setOpen(false)}>
        <PaymentSettingsForm
          bank={bank}
          onSaved={(saved) => {
            state.setData(saved)
            setOpen(false)
          }}
        />
      </Modal>
    </Card>
  )
}
