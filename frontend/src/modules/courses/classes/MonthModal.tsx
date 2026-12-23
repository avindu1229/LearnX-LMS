import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { errorMessage } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import type { Month } from '../api/monthsApi'
import { freeMonths } from './classLook'
import { MonthPriceFields } from './MonthPriceFields'
import { type MonthPrices, priceOf, savePrice } from './monthPrices'

/** What MonthModal needs. `start` is the month that is chosen first. */
type MonthModalProps = {
  courseId: number
  classId: number
  months: Month[]
  prices: MonthPrices
  start: string
  onClose: () => void
  /** Gives the month back, like 2026-12. */
  onSaved: (period: string) => void
}

/** The window to add a month: the month, its price and its first topic, all together. */
export function MonthModal(props: MonthModalProps) {
  const { courseId, classId, months, prices, start, onClose, onSaved } = props
  const priceText = (month: string) => String(priceOf(prices, month)?.price ?? '')
  const [period, setPeriod] = useState(start)
  const [price, setPrice] = useState(priceText(start))
  const [topic, setTopic] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await savePrice(courseId, prices, period, Number(price))
      // The first topic makes the month in the database too.
      await coursesApi.createTopic(courseId, { name: topic, packageId: classId, period })
      onSaved(period)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }
  return (
    <Modal open title="Add a month" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {error ? <Alert>{error}</Alert> : null}
        <MonthPriceFields
          free={freeMonths(months)}
          period={period}
          setPeriod={(month) => {
            setPeriod(month)
            setPrice(priceText(month))
          }}
          price={price}
          setPrice={setPrice}
        />
        <TextField
          label="First topic of this month"
          name="topic"
          required
          minLength={2}
          maxLength={150}
          placeholder="For example: Atoms"
          hint="You can add more topics later."
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
        <div className="form-actions">
          <Button type="submit" loading={busy}>
            Add month
          </Button>
        </div>
      </form>
    </Modal>
  )
}
