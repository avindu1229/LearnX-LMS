import { ChevronDown, Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatMonth, plural } from '../../../lib/format'
import type { Month } from '../api/monthsApi'
import { thisMonth } from './classLook'

/** What MonthCard needs. `tag` is the price label of the lecturer. */
type MonthCardProps = {
  month: Month
  open: boolean
  tag?: ReactNode
  onToggle: () => void
  children: ReactNode
}

/** One month as a card. A click opens it, and its lessons show inside the card. */
export function MonthCard({ month, open, tag, onToggle, children }: MonthCardProps) {
  const [year, number] = month.period.split('-')
  const short = new Date(Number(year), Number(number) - 1).toLocaleDateString('en-GB', { month: 'short' })
  const lessons = month.tutes + month.papers + month.recordings + month.liveClasses
  return (
    <article className={`month-card ${open ? 'open' : ''}`}>
      <button type="button" className="month-card-top" aria-expanded={open} onClick={onToggle}>
        <span className="month-leaf">
          <strong>{short}</strong>
          <small>{year}</small>
        </span>
        <span className="month-card-text">
          <strong>
            {formatMonth(month.period)}
            {month.period === thisMonth() ? <em>This month</em> : null}
          </strong>
          <small>
            {month.topicNames.join(', ') || month.title || 'No topics yet'} · {plural(lessons, 'lesson')}
            {month.drafts ? ` · ${plural(month.drafts, 'draft')}` : ''}
          </small>
        </span>
        {tag}
        {month.isOpen ? null : <Lock size={18} aria-label="Locked" />}
        <ChevronDown size={20} className="month-arrow" />
      </button>
      {open ? <div className="month-card-body">{children}</div> : null}
    </article>
  )
}
