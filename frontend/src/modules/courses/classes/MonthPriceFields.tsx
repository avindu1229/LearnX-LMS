import { SelectField, TextField } from '../../../components/FormFields'
import { formatMonth } from '../../../lib/format'
import { thisMonth } from './classLook'

/** What MonthPriceFields needs. `free` are the months to choose from. */
type MonthPriceFieldsProps = {
  free: string[]
  period: string
  setPeriod: (period: string) => void
  price: string
  setPrice: (price: string) => void
}

/** The month and its price, next to each other. */
export function MonthPriceFields({ free, period, setPeriod, price, setPrice }: MonthPriceFieldsProps) {
  return (
    <>
      <div className="form-row">
        <SelectField label="Month" required value={period} onChange={(e) => setPeriod(e.target.value)}>
          {free.map((month) => (
            <option key={month} value={month}>
              {formatMonth(month)}
              {month === thisMonth() ? ' (this month)' : ''}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Price in LKR"
          name="price"
          type="number"
          required
          min={1}
          placeholder="2500"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </div>
      <small className="hint">{period < thisMonth() ? overHint : onePriceHint}</small>
    </>
  )
}

/** A month has one price for the whole course. So the revision class cannot have its own price. */
export const onePriceHint = 'One price for the month. It covers all your classes in this course.'

/** The marketplace does not sell a month that is over. */
const overHint = 'This month is over, so new students cannot buy it.'
