import { Eye, EyeOff, Layers, Users } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { formatLkr, plural } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import type { CourseSummary } from '../api/coursesApi'
import { CourseCover } from '../shared/CourseCover'

/** What AdminCourseCard needs. */
type AdminCourseCardProps = { course: CourseSummary; onHide: () => void; onChanged: () => void }

/** One course for the admin: look inside, hide it, or show it again. */
export function AdminCourseCard({ course, onHide, onChanged }: AdminCourseCardProps) {
  const show = async () => {
    try {
      await courseAdminApi.show(course.id)
      notify.success('Students can see this course again.')
      onChanged()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <article className="course-card">
      <CourseCover course={course}>
        <Badge value={course.hiddenReason ? 'HIDDEN' : course.status} />
      </CourseCover>
      <div className="course-card-body">
        <h3>{course.title}</h3>
        <div className="meta">
          <span>{course.lecturer.fullName}</span>
          <span>
            <Users size={14} /> {plural(course.studentCount, 'student')}
          </span>
          <span>
            <Layers size={14} /> {plural(course.topicCount, 'topic')}
          </span>
          <span>{course.priceLkr > 0 ? formatLkr(course.priceLkr) : 'Free'}</span>
        </div>
        {course.hiddenReason ? <p className="hidden-reason">{course.hiddenReason}</p> : null}
        <div className="row">
          <Link className="btn btn-secondary btn-sm" to={`/courses/${course.id}`}>
            Look inside
          </Link>
          {course.hiddenReason ? (
            <Button className="btn-sm" variant="secondary" onClick={show}>
              <Eye size={14} /> Show again
            </Button>
          ) : course.status === 'PUBLISHED' ? (
            <Button className="btn-sm" variant="ghost" onClick={onHide}>
              <EyeOff size={14} /> Hide
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  )
}
