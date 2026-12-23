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
  // A lecturer cannot publish or archive a course while an admin hides it.
  const canChange = course.isOwner && !course.hiddenReason
  const published = course.status === 'PUBLISHED'
  const button = (
    <Button
      variant={published ? 'secondary' : 'primary'}
      loading={busy}
      onClick={() => setStatus(published ? 'ARCHIVED' : 'PUBLISHED')}
    >
      {published ? 'Archive' : 'Publish'}
    </Button>
  )
  return (
    <CourseBanner
      course={course}
      badges={<Badge value={course.hiddenReason ? 'HIDDEN' : course.status} />}
      actions={canChange ? button : null}
      side={<CourseFacts course={course} />}
    />
  )
}
