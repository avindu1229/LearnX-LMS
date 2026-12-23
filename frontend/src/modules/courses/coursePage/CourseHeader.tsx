import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import type { CourseDetail } from '../api/coursesApi'
import { CourseBanner } from '../shared/CourseBanner'
import { CourseFacts } from './CourseFacts'
import { useCourseStatus } from './useCourseStatus'

/** What CourseHeader needs. */
type CourseHeaderProps = { course: CourseDetail; onChange: () => void }

/** The top of the course page for a lecturer or an admin. The lecturer decides when students can see it. */
export function CourseHeader({ course, onChange }: CourseHeaderProps) {
  const { busy, setStatus } = useCourseStatus(course, onChange)
  // A lecturer cannot archive a course while an admin hides it.
  const canArchive = course.isOwner && !course.hiddenReason && course.status === 'PUBLISHED'
  // The button to publish is in the step list below the banner (ReadyForStudents).
  const button = (
    <Button variant="secondary" loading={busy} onClick={() => setStatus('ARCHIVED')}>
      Archive
    </Button>
  )
  return (
    <CourseBanner
      course={course}
      badges={<Badge value={course.hiddenReason ? 'HIDDEN' : course.status} />}
      actions={canArchive ? button : null}
      side={<CourseFacts course={course} />}
    />
  )
}
