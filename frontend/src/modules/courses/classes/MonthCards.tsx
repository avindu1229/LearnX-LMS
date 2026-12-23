import { CalendarDays, Lock, Plus } from 'lucide-react'
import { formatMonth, plural } from '../../../lib/format'
import type { Month } from '../api/monthsApi'
import { Choices } from '../shared/Choices'
import { startMonth, thisMonth } from './classLook'
import { AddCard, PickCard } from './PickCard'

/** What MonthCards needs. Only the lecturer gets `onAdd`. */
type MonthCardsProps = {
  months: Month[]
  chosen: Month | undefined
  onChoose: (period: string) => void
  onAdd?: () => void
}

/** The year of a month, like 2026. */
const yearOf = (month: Month) => month.period.slice(0, 4)

/** Step 2: the months of the chosen class as cards, one year at a time. */
export function MonthCards({ months, chosen, onChoose, onAdd }: MonthCardsProps) {
  const years = [...new Set(months.map(yearOf))].sort()
  const year = chosen ? yearOf(chosen) : years.at(-1)
  const ofYear = months.filter((month) => yearOf(month) === year)
  ofYear.sort((a, b) => a.period.localeCompare(b.period))
  // Another year starts with its best month.
  const chooseYear = (value: string) => {
    const first = startMonth(months.filter((month) => yearOf(month) === value))
    if (first) onChoose(first.period)
  }
  return (
    <section>
      <div className="row-between">
        <h2 className="pick-title">Month</h2>
        {years.length > 1 && year ? (
          <Choices
            label="Year"
            value={year}
            options={years.map((value) => ({ value, label: value }))}
            onChange={chooseYear}
          />
        ) : null}
      </div>
      {months.length === 0 && !onAdd ? <p className="muted">This class has no months yet.</p> : null}
      <div className="pick-row months">
        {ofYear.map((month) => (
          <PickCard
            key={month.id}
            icon={month.isOpen ? <CalendarDays size={18} /> : <Lock size={18} aria-label="Locked" />}
            title={formatMonth(month.period)}
            chosen={month.id === chosen?.id}
            onClick={() => onChoose(month.period)}
          >
            <small>{month.title || month.topicNames[0] || 'No title yet'}</small>
            <small>
              {plural(month.tutes + month.papers + month.recordings + month.liveClasses, 'lesson')}
              {month.drafts ? ` · ${plural(month.drafts, 'draft')}` : ''}
              {month.period === thisMonth() ? <em>This month</em> : null}
            </small>
          </PickCard>
        ))}
        {onAdd ? <AddCard icon={<Plus size={18} />} title="Add month" onClick={onAdd} /> : null}
      </div>
    </section>
  )
}
