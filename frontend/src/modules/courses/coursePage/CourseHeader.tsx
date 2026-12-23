import { Pencil } from 'lucide-react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import type { CourseDetail } from '../api/coursesApi'
import { CourseBanner } from '../shared/CourseBanner'
import { CourseFacts } from './CourseFacts'
import { useCourseStatus } from './useCourseStatus'

/** What CourseHeader needs. */
type CourseHeaderProps = {
  course: CourseDetail
  onEdit: () => void
  onChange: () => void
}

/** The top of the course page for a lecturer or an admin. */
export function CourseHeader({ course, onEdit, onChange }: CourseHeaderProps) {
  const { busy, setStatus } = useCourseStatus(course, onChange)
  // A lecturer cannot publish or archive a course while an admin hides it.
  const buttons = course.isOwner ? (
    <>
      <Button variant="secondary" onClick={onEdit}>
        <Pencil size={15} /> Edit
      </Button>
      {course.hiddenReason ? null : course.status === 'PUBLISHED' ? (
        <Button variant="secondary" loading={busy} onClick={() => setStatus('ARCHIVED')}>
          Archive
        </Button>
      ) : (
        <Button loading={busy} onClick={() => setStatus('PUBLISHED')}>
          Publish
        </Button>
      )}
    </>
  ) : null
  return (
    <CourseBanner
      course={course}
      badges={<Badge value={course.hiddenReason ? 'HIDDEN' : course.status} />}
      actions={buttons}
      side={<CourseFacts course={course} />}
    />
  )
}
