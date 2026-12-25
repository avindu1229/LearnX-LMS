import { ArrowRight, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import type { CourseSummary } from '../api/coursesApi'

/** What LecturerButtons needs. */
type LecturerButtonsProps = {
  course: CourseSummary
  onEdit: () => void
  onHide: () => void
  onChanged: () => void
}

/** What the admin can do with one lecturer: look inside, edit, hide or show, and remove an empty one. */
export function LecturerButtons({ course, onEdit, onHide, onChanged }: LecturerButtonsProps) {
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
    <footer className="lecturer-buttons">
      <Button className="btn-sm" variant="ghost" onClick={onEdit}>
        <Pencil size={14} /> Edit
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
      <Link className="btn btn-secondary btn-sm" to={`/courses/${course.id}`}>
        Look inside <ArrowRight size={14} />
      </Link>
    </footer>
  )
}
