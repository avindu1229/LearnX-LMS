import { ScanSearch } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { plural } from '../../../lib/format'
import type { ApiState } from '../../../lib/useApi'
import type { CourseOverview } from '../api/courseAdminApi'

/** Published courses with a possible problem: empty topics or no students. */
export function NeedsLookCard({ overview }: { overview: ApiState<CourseOverview> }) {
  const courses = overview.data?.needsLook ?? []
  if (courses.length === 0) return null
  return (
    <Card title="Needs a look" icon={ScanSearch}>
      <ul className="list">
        {courses.map((c) => (
          <li key={c.courseId}>
            <div className="list-main">
              <strong>{c.title}</strong>
              <span className="muted small">{c.lecturerName}</span>
            </div>
            <span className="row">
              {c.emptyTopics > 0 ? (
                <span className="badge badge-amber">{plural(c.emptyTopics, 'empty topic')}</span>
              ) : null}
              {c.studentCount === 0 ? <span className="badge badge-gray">No students yet</span> : null}
              <Link to={`/courses/${c.courseId}`}>Open</Link>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
