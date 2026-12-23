import { Layers, Users, Wallet } from 'lucide-react'
import { formatLkr } from '../../../lib/format'
import type { CourseDetail } from '../api/coursesApi'

/** Topics, students and the monthly fee, on the right side of the banner. */
export function CourseFacts({ course }: { course: CourseDetail }) {
  return (
    <dl className="course-facts">
      <div>
        <dt>
          <Layers size={15} /> Topics
        </dt>
        <dd>{course.topicCount}</dd>
      </div>
      <div>
        <dt>
          <Users size={15} /> Students
        </dt>
        <dd>{course.studentCount}</dd>
      </div>
      <div>
        <dt>
          <Wallet size={15} /> Monthly fee
        </dt>
        <dd>{course.priceLkr > 0 ? formatLkr(course.priceLkr) : 'Free'}</dd>
      </div>
    </dl>
  )
}
