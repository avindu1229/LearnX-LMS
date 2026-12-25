import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { formatMonth } from '../../../lib/format'
import { errorMessage } from '../../../lib/useApi'
import { onePriceHint } from './MonthPriceFields'
import { type MonthPrices, priceOf, savePrice } from './monthPrices'

/** What PriceModal needs. */
type PriceModalProps = { courseId: number; period: string; prices: MonthPrices; onClose: () => void }

/** The window to change the price of a month, or to stop selling it. */
export function PriceModal({ courseId, period, prices, onClose }: PriceModalProps) {
  const old = priceOf(prices, period)
  const [price, setPrice] = useState(old ? String(old.price) : '')
  const [onSale, setOnSale] = useState(old?.isActive ?? true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await savePrice(courseId, prices, period, Number(price), onSale)
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }
  return (
    <Modal open title={`Price of ${formatMonth(period)}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          label="Price in LKR"
          name="price"
          type="number"
          required
          min={1}
          hint={onePriceHint}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        {old ? (
          <label className="row">
            <input type="checkbox" checked={onSale} onChange={(e) => setOnSale(e.target.checked)} /> Students
            can buy this month
          </label>
        ) : null}
        <div className="form-actions">
          <Button type="submit" loading={busy}>
            Save price
          </Button>
        </div>
      </form>
    </Modal>
  )
}
