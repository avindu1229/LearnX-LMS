import { BookOpen, Layers, Users } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { formatLkr } from '../../../lib/format'
import type { CourseSummary } from '../api/coursesApi'
import { courseColor } from '../shared/courseLook'

/** One course in the course list. */
export function CourseCard({ c, to }: { c: CourseSummary; to: string }) {
  return (
    <Link to={to} className="course-card">
      <div className="course-banner" style={{ background: courseColor(c.id) }} />
      <div className="row-between">
        <span className="badge badge-blue">{c.courseCode}</span>
        <Badge value={c.status} />
      </div>
      <h3>{c.title}</h3>
      <div className="meta">
        <span>
          <BookOpen size={14} />
          {c.subject.name}
        </span>
        <span>
          <Layers size={14} />
          {c.topicCount} topics
        </span>
        <span>
          <Users size={14} />
          {c.studentCount} students
        </span>
      </div>
      <div className="row-between small muted">
        <span>{c.lecturer.fullName}</span>
        <span>{c.priceLkr > 0 ? `${formatLkr(c.priceLkr)} / month` : 'Free'}</span>
      </div>
    </Link>
  )
}
