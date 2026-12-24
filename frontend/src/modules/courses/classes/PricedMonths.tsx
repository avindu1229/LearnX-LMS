import { Button } from '../../../components/Button'
import { formatMonth } from '../../../lib/format'
import type { Month } from '../api/monthsApi'
import { thisMonth } from './classLook'
import type { MonthPrices } from './monthPrices'
import { PriceTag } from './PriceTag'

/** What PricedMonths needs. */
type PricedMonthsProps = { months: Month[]; prices: MonthPrices; onAdd: (period: string) => void }

/** Months that have a price, but no lessons in this class yet. So no price stays hidden from the lecturer. */
export function PricedMonths({ months, prices, onAdd }: PricedMonthsProps) {
  const rows = prices.rows.filter(
    (row) => row.period >= thisMonth() && !months.some((month) => month.period === row.period),
  )
  return rows.map((row) => (
    <div key={row.id} className="month-priced">
      <span>
        <strong>{formatMonth(row.period)}</strong> has a price, but nothing in this class yet.
      </span>
      <PriceTag prices={prices} period={row.period} />
      <Button variant="secondary" className="btn-sm" onClick={() => onAdd(row.period)}>
        Add this month
      </Button>
    </div>
  ))
}
