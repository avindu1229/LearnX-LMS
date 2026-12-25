import { useState } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Bank, paymentsApi } from '../api/paymentsApi'

/** The boxes of the form: the name in the data, the label, an example and the longest text. */
const boxes = [
  ['whatsappNumber', 'WhatsApp number of the admin', '0771234567', 16],
  ['bankName', 'Bank', 'Name of the bank', 100],
  ['branch', 'Branch', 'Name of the branch', 100],
  ['accountName', 'Account name', 'Name on the account', 100],
  ['accountNumber', 'Account number', 'Number of the account', 40],
] as const

/** The admin changes the WhatsApp number and the bank account. */
export function PaymentSettingsForm({ bank, onSaved }: { bank: Bank; onSaved: (bank: Bank) => void }) {
  const [values, setValues] = useState<Bank>(bank)
  const [busy, setBusy] = useState(false)
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      onSaved(await paymentsApi.saveBank(values))
      notify.success('Saved. Students see it now.')
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="stack" onSubmit={save}>
      {boxes.map(([name, label, example, maxLength]) => (
        <TextField
          key={name}
          label={label}
          placeholder={example}
          maxLength={maxLength}
          value={values[name] ?? ''}
          onChange={(e) => setValues({ ...values, [name]: e.target.value })}
        />
      ))}
      <Button loading={busy}>Save</Button>
    </form>
  )
}
