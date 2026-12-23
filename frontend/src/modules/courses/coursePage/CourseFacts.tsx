import { Layers, Users } from 'lucide-react'
import type { CourseDetail } from '../api/coursesApi'

/** The number of topics and students, on the right side of the banner. */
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
    </dl>
  )
}
