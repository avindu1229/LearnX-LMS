import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { plural } from '../../../lib/format'
import type { CourseSummary } from '../api/coursesApi'
import type { CoursePackage } from '../api/packagesApi'
import { ClassCover } from './ClassCover'
import { InsideList } from './InsideList'

/** What ClassCard needs. */
type ClassCardProps = {
  item: CoursePackage
  course: CourseSummary
  /** A student sees how many months are open. */
  student?: boolean
  /** Something extra above the button, for example the price. */
  children?: ReactNode
}

/** One class as a card: theory, revision or paper. A click opens its months. */
export function ClassCard({ item, course, student, children }: ClassCardProps) {
  const grade = course.grade ? `Grade ${course.grade} ` : ''
  const months = student
    ? `${item.openMonthCount} of ${plural(item.monthCount, 'month')} open`
    : plural(item.monthCount, 'month')
  return (
    <Link to={`/classes/${item.id}`} className="course-card class-card">
      <ClassCover
        course={course}
        kind={item.kind}
        title={item.name}
        note={`${grade}${course.subject.name}`}
      />
      <div className="course-card-body">
        <span className="muted small">{course.lecturer.fullName}</span>
        <InsideList inside={item} />
        {children}
        <div className="row-between small class-card-foot">
          <strong>{item.monthCount ? months : 'No months yet'}</strong>
          <strong className="course-card-go">
            Open months <ArrowRight size={14} />
          </strong>
        </div>
      </div>
    </Link>
  )
}
