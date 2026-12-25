import { GraduationCap, Layers } from 'lucide-react'
import { Badge } from '../../../components/Badge'
import type { CourseDetail } from '../api/coursesApi'
import { BannerFacts } from '../shared/BannerFacts'
import { CourseBanner } from '../shared/CourseBanner'

/** The top of the course page for a lecturer or an admin. */
export function CourseHeader({ course }: { course: CourseDetail }) {
  const facts = [
    { icon: GraduationCap, name: 'Student', value: course.studentCount },
    { icon: Layers, name: 'Topic', value: course.topicCount },
  ]
  return (
    <CourseBanner
      course={course}
      badges={<Badge value={course.hiddenReason ? 'HIDDEN' : course.status} />}
      side={<BannerFacts facts={facts} />}
    />
  )
}
