import { Eye, EyeOff, Layers, Pencil, Trash2, Users } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { plural } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import type { CourseSummary } from '../api/coursesApi'
import { LecturerClasses } from './LecturerClasses'

/** What LecturerCard needs. */
type LecturerCardProps = {
  course: CourseSummary
  onEdit: () => void
  onHide: () => void
  onChanged: () => void
}

/** One lecturer in a course: the grade, the classes, and the buttons of the admin. */
export function LecturerCard({ course, onEdit, onHide, onChanged }: LecturerCardProps) {
  /** Runs one action, says how it went, and loads the page again. */
  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action()
      notify.success(message)
      onChanged()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const show = () => run(() => courseAdminApi.show(course.id), 'Students can see it again.')
  const remove = () => {
    if (window.confirm(`Remove ${course.lecturer.fullName} from ${course.title}?`))
      void run(() => courseAdminApi.remove(course.id), 'Lecturer removed.')
  }
  const empty = course.topicCount === 0 && course.studentCount === 0
  return (
    <article className="card lecturer-card">
      <div className="row-between">
        <h2>{course.lecturer.fullName}</h2>
        <Badge value={course.hiddenReason ? 'HIDDEN' : course.status} />
      </div>
      <div className="meta">
        <span>{course.title}</span>
        <span>{course.courseCode}</span>
        <span>
          <Users size={14} /> {plural(course.studentCount, 'student')}
        </span>
        <span>
          <Layers size={14} /> {plural(course.topicCount, 'topic')}
        </span>
      </div>
      {course.hiddenReason ? <p className="hidden-reason">{course.hiddenReason}</p> : null}
      <LecturerClasses courseId={course.id} />
      <div className="row">
        <Link className="btn btn-secondary btn-sm" to={`/courses/${course.id}`}>
          <Eye size={14} /> Look inside
        </Link>
        <Button className="btn-sm" variant="ghost" onClick={onEdit}>
          <Pencil size={14} /> Edit details
        </Button>
        {course.hiddenReason ? (
          <Button className="btn-sm" variant="ghost" onClick={show}>
            <Eye size={14} /> Show again
          </Button>
        ) : course.status === 'PUBLISHED' ? (
          <Button className="btn-sm" variant="ghost" onClick={onHide}>
            <EyeOff size={14} /> Hide
          </Button>
        ) : null}
        {empty ? (
          <Button className="btn-sm" variant="ghost" onClick={remove}>
            <Trash2 size={14} /> Remove
          </Button>
        ) : null}
      </div>
    </article>
  )
}
