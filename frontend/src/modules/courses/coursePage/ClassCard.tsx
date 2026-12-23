import { CalendarDays, Package } from 'lucide-react'
import { Card } from '../../../components/Card'
import { formatMonth, plural } from '../../../lib/format'
import type { Topic } from '../api/coursesApi'
import type { CoursePackage } from '../api/packagesApi'

/** One class: its months, and the topics that are taught in each month. */
export function ClassCard({ item, topics }: { item: CoursePackage; topics: Topic[] }) {
  // Every month once, the newest first.
  const months = [...new Set(topics.map((topic) => topic.period ?? ''))].sort().reverse()
  return (
    <Card
      title={item.name}
      icon={Package}
      actions={<span className="muted small">{plural(months.length, 'month')}</span>}
    >
      {months.length === 0 ? <p className="muted">No topics in this class yet.</p> : null}
      <ul className="list">
        {months.map((month) => (
          <li key={month}>
            <CalendarDays size={16} />
            <div className="list-main">
              <strong>{formatMonth(month)}</strong>
              <small className="muted">
                {topics
                  .filter((topic) => topic.period === month)
                  .map((topic) => topic.name)
                  .join(', ')}
              </small>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
