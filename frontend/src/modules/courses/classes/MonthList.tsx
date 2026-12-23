import type { Month } from '../api/monthsApi'
import { MonthLessons } from '../month/MonthLessons'
import { startMonth, thisMonth } from './classLook'
import { MonthCard } from './MonthCard'
import type { MonthPrices } from './monthPrices'
import { PriceTag } from './PriceTag'
import { YearChoice, yearOf } from './YearChoice'

/** What MonthList needs. `chosen` is the month in the address. The value 'none' means every card is closed. */
type MonthListProps = {
  classId: number
  months: Month[]
  chosen: string | null
  version: number
  prices?: MonthPrices
  onChoose: (period: string) => void
  onChange: () => void
}

/** The month cards. One card is open at a time, and its lessons are inside. */
export function MonthList(props: MonthListProps) {
  const { classId, months, chosen, version, prices, onChoose, onChange } = props
  const first = startMonth(months)?.period ?? thisMonth()
  const open = chosen ?? first
  const year = yearOf(open === 'none' ? first : open)
  // A short list shows every month. A long list shows one year at a time.
  const long = months.length > 12
  const ofYear = months.filter((month) => !long || yearOf(month.period) === year)
  ofYear.sort((a, b) => a.period.localeCompare(b.period))
  // Another year starts with its best month.
  const chooseYear = (value: string) =>
    onChoose(startMonth(months.filter((month) => yearOf(month.period) === value))?.period ?? 'none')
  return (
    <>
      {long ? <YearChoice months={months} year={year} onChange={chooseYear} /> : null}
      {ofYear.map((month) => (
        <MonthCard
          key={month.id}
          month={month}
          open={open === month.period}
          tag={prices ? <PriceTag prices={prices} period={month.period} /> : null}
          onToggle={() => onChoose(open === month.period ? 'none' : month.period)}
        >
          <MonthLessons
            classId={classId}
            period={month.period}
            version={version}
            prices={prices}
            onChange={onChange}
          />
        </MonthCard>
      ))}
    </>
  )
}
