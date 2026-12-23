import { ChevronLeft, ChevronRight, Lock, Plus } from 'lucide-react'
import { Link } from 'react-router'
import type { Month } from '../api/monthsApi'
import { thisMonth } from './classLook'

/** What YearBar needs. Only a lecturer can add a month. */
type YearBarProps = {
  months: Month[]
  year: number
  setYear: (year: number) => void
  onAdd?: (period: string) => void
}

/** January to December of one year. A month with lessons is a link, and a lecturer can add an empty one. */
export function YearBar({ months, year, setYear, onAdd }: YearBarProps) {
  return (
    <section className="card year-bar" aria-label={`Months of ${year}`}>
      <div className="year-bar-year">
        <button className="icon-btn" aria-label="Year before" onClick={() => setYear(year - 1)}>
          <ChevronLeft size={18} />
        </button>
        <strong>{year}</strong>
        <button className="icon-btn" aria-label="Next year" onClick={() => setYear(year + 1)}>
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="year-bar-months">
        {Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`).map((period) => (
          <YearBarMonth
            key={period}
            period={period}
            month={months.find((m) => m.period === period)}
            onAdd={onAdd}
          />
        ))}
      </div>
    </section>
  )
}

/** One of the twelve months. */
function YearBarMonth(props: { period: string; month?: Month; onAdd?: (period: string) => void }) {
  const { period, month, onAdd } = props
  const name = new Date(`${period}-01T00:00`).toLocaleDateString('en-GB', { month: 'short' })
  const now = period === thisMonth() ? 'now' : ''
  if (month)
    return (
      <Link
        className={`year-month ${month.isOpen ? 'open' : 'locked'} ${now}`}
        to={`/classes/${month.packageId}/${period}`}
      >
        {name} {month.isOpen ? null : <Lock size={12} aria-label="locked" />}
      </Link>
    )
  if (onAdd)
    return (
      <button className={`year-month add ${now}`} aria-label={`Add ${name}`} onClick={() => onAdd(period)}>
        {name} <Plus size={12} />
      </button>
    )
  return <span className={`year-month ${now}`}>{name}</span>
}
