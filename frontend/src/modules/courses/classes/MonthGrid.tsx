import { useState } from 'react'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { formatLkr, formatMonth } from '../../../lib/format'
import type { Month } from '../api/monthsApi'
import { AddMonthCard } from './AddMonthCard'
import { startMonth, thisMonth } from './classLook'
import { MonthCard } from './MonthCard'
import type { MonthPrices } from './monthPrices'
import { PriceTag } from './PriceTag'
import { YearChoice, yearOf } from './YearChoice'

/** What MonthGrid needs. Only the lecturer has `prices` and can add a month. */
type MonthGridProps = {
  courseId: number
  months: Month[]
  prices?: MonthPrices
  /** Opens the window to add a month. Without a period the window chooses the next free month. */
  onAdd: (period?: string) => void
}

/** The months of a class as boxes. For the lecturer, the last box adds a month. */
export function MonthGrid({ courseId, months, prices, onAdd }: MonthGridProps) {
  const [year, setYear] = useState(yearOf(startMonth(months)?.period ?? thisMonth()))
  // A short list shows every month. A long list shows one year at a time.
  const long = months.length > 12
  const shown = months.filter((month) => !long || yearOf(month.period) === year)
  shown.sort((a, b) => a.period.localeCompare(b.period))
  // Months with a price, but with nothing in this class yet.
  const priced = (prices?.rows ?? []).filter(
    (row) => row.period >= thisMonth() && !months.some((month) => month.period === row.period),
  )
  return (
    <>
      {long ? <YearChoice months={months} year={year} onChange={setYear} /> : null}
      <Stagger className="month-grid">
        {shown.map((month) => (
          <StaggerItem key={month.id}>
            <MonthCard
              courseId={courseId}
              month={month}
              price={prices ? <PriceTag prices={prices} period={month.period} /> : null}
            />
          </StaggerItem>
        ))}
        {priced.map((row) => (
          <StaggerItem key={`price-${row.id}`}>
            <AddMonthCard
              title={`Add ${formatMonth(row.period)}`}
              text={`The price is set: ${formatLkr(row.price)}. This class has nothing in it yet.`}
              onClick={() => onAdd(row.period)}
            />
          </StaggerItem>
        ))}
        {prices ? (
          <StaggerItem>
            <AddMonthCard
              title={months.length ? 'Add month' : 'Add your first month'}
              text="Choose the month, its price and the first topic."
              onClick={() => onAdd()}
            />
          </StaggerItem>
        ) : null}
      </Stagger>
    </>
  )
}
