import { ArrowRight, Lock, LockOpen } from 'lucide-react'
import { Link } from 'react-router'
import type { Month } from '../api/monthsApi'
import type { PackageKind } from '../api/packagesApi'
import { plural } from '../../../lib/format'
import { classLook, thisMonth } from './classLook'
import { InsideList } from './InsideList'

/** What MonthCard needs. */
type MonthCardProps = { month: Month; kind: PackageKind; student: boolean }

/** One month as a card: its name, its topics, and how many lessons it has. */
export function MonthCard({ month, kind, student }: MonthCardProps) {
  const date = new Date(`${month.period}-01T00:00`)
  return (
    <Link to={`/classes/${month.packageId}/${month.period}`} className="course-card month-card">
      <div className="month-cover" style={{ '--cover': classLook[kind].color } as React.CSSProperties}>
        <strong>{date.toLocaleDateString('en-GB', { month: 'long' })}</strong>
        <span>{date.getFullYear()}</span>
        {month.period === thisMonth() ? <em>This month</em> : null}
      </div>
      <div className="course-card-body">
        <h3>{month.title || month.topicNames[0] || 'No lessons yet'}</h3>
        {month.topicNames.length > 0 ? (
          <p className="muted small month-topics">{month.topicNames.join(' · ')}</p>
        ) : null}
        <InsideList inside={month} />
        <div className="row-between small class-card-foot">
          {student ? (
            <strong className={month.isOpen ? 'month-open' : 'month-locked'}>
              {month.isOpen ? <LockOpen size={14} /> : <Lock size={14} />}
              {month.isOpen ? 'Open for you' : 'Locked'}
            </strong>
          ) : (
            <strong className={month.drafts ? 'month-draft' : ''}>
              {month.drafts
                ? `${plural(month.drafts, 'draft')} to publish`
                : plural(month.topicNames.length, 'topic')}
            </strong>
          )}
          <strong className="course-card-go">
            {month.isOpen ? 'Open' : 'Look inside'} <ArrowRight size={14} />
          </strong>
        </div>
      </div>
    </Link>
  )
}
