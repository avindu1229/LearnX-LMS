import { Badge } from '../../../components/Badge'
import type { CourseDetail } from '../api/coursesApi'
import { CourseBanner } from '../shared/CourseBanner'
import { CourseFacts } from './CourseFacts'

/** The top of the course page for a lecturer or an admin. */
export function CourseHeader({ course }: { course: CourseDetail }) {
  return (
    <CourseBanner
      course={course}
      badges={<Badge value={course.hiddenReason ? 'HIDDEN' : course.status} />}
      side={<CourseFacts course={course} />}
    />
  )
}
