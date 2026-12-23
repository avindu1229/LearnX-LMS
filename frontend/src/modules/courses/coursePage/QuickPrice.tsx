import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { formatMonth } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { marketplaceApi } from '../../engagement/api/marketplaceApi'
import { thisMonth } from '../classes/classLook'

/** What QuickPrice needs. */
type QuickPriceProps = { courseId: number; onSaved: () => void }

/** A small form for the price of this month. Other months are in the "Monthly prices" tab. */
export function QuickPrice({ courseId, onSaved }: QuickPriceProps) {
  const [price, setPrice] = useState('')
  const [busy, setBusy] = useState(false)
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await marketplaceApi.addPricing(courseId, thisMonth(), Number(price))
      notify.success('Price saved.')
      onSaved()
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="field quick-price" onSubmit={save}>
      <label htmlFor="quick-price">{formatMonth(thisMonth())}, LKR</label>
      <input
        id="quick-price"
        type="number"
        min={1}
        required
        placeholder="2500"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
      />
      <Button type="submit" className="btn-sm" loading={busy}>
        Save price
      </Button>
    </form>
  )
}
