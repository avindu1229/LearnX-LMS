import { ArrowRight, Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { formatDateTime, plural } from '../../../lib/format'
import type { Month } from '../api/monthsApi'
import { courseColor } from '../shared/courseLook'
import { monthName, thisMonth } from './classLook'
import { MonthCounts } from './MonthCounts'
import { monthLink } from './usePlace'

/** What MonthCard needs. `price` is the price label of the lecturer. */
type MonthCardProps = { courseId: number; month: Month; price?: ReactNode }

/** One month as a box. The whole box is a link to the page with the lessons of this month. */
export function MonthCard({ courseId, month, price }: MonthCardProps) {
  const now = month.period === thisMonth()
  const { nextLiveAt } = month
  return (
    <Link
      className={`month-box ${month.isOpen ? '' : 'locked'} ${now ? 'now' : ''}`}
      style={{ '--cover': courseColor(courseId) } as React.CSSProperties}
      to={monthLink(courseId, month.packageId, month.period)}
    >
      <span className="month-box-top">
        <span>
          <strong>{monthName(month.period)}</strong>
          <small>{month.period.slice(0, 4)}</small>
        </span>
        {now ? <em>This month</em> : null}
        {month.isOpen ? null : (
          <em>
            <Lock size={13} /> Locked
          </em>
        )}
      </span>
      <span className="month-box-body">
        <strong>{month.topicNames.join(', ') || month.title || 'No topics yet'}</strong>
        <MonthCounts month={month} />
        {nextLiveAt ? <small>Next live class: {formatDateTime(nextLiveAt)}</small> : null}
        {month.drafts ? <small>{plural(month.drafts, 'draft')}, not published yet</small> : null}
      </span>
      <span className="month-box-foot">
        {price}
        <span>
          {month.isOpen ? 'Open' : 'Look inside'} <ArrowRight size={16} />
        </span>
      </span>
    </Link>
  )
}
