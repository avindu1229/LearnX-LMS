import { Upload } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { SelectField, TextField } from '../../../components/FormFields'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Payment, paymentsApi } from '../api/paymentsApi'

/** The ways to pay. */
const methods = [
  ['BANK_TRANSFER', 'Bank transfer'],
  ['ONLINE_TRANSFER', 'Online transfer'],
  ['CASH_DEPOSIT', 'Cash deposit'],
] as const

/** Upload the bank slip. */
export function SlipForm({ payment, onDone }: { payment: Payment; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [method, setMethod] = useState('BANK_TRANSFER')
  const [amount, setAmount] = useState(String(payment.amount))
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) {
      notify.error('Choose the slip file (PDF, JPG or PNG).')
      return
    }
    const form = new FormData()
    form.append('file', file)
    form.append('paymentDate', date)
    form.append('paymentMethod', method)
    form.append('amount', amount)
    if (note.trim()) form.append('note', note.trim())
    setBusy(true)
    try {
      await paymentsApi.uploadSlip(payment.id, form)
      notify.success('Slip uploaded. An admin will check it soon.')
      onDone()
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      <div className="field">
        <label htmlFor="slip">Payment slip</label>
        <input
          id="slip"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      <div className="row">
        <TextField
          label="Payment date"
          type="date"
          value={date}
          max={new Date().toISOString().slice(0, 10)}
          onChange={(e) => setDate(e.target.value)}
          required
        />
        <SelectField label="Method" value={method} onChange={(e) => setMethod(e.target.value)}>
          {methods.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Amount paid (LKR)"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
      </div>
      <TextField
        label="Note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
      />
      <Button loading={busy}>
        <Upload size={16} />
        Upload slip
      </Button>
    </form>
  )
}
