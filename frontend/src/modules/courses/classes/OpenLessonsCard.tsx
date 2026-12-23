import { ArrowRight, Users } from 'lucide-react'
import { Link } from 'react-router'
import type { CourseDetail } from '../api/coursesApi'
import { plural } from '../../../lib/format'

/** The card for lessons without a month. Every student of the course can open them. */
export function OpenLessonsCard({ course }: { course: CourseDetail }) {
  const topics = course.topics.filter((topic) => !topic.packageId)
  return (
    <Link to={`/courses/${course.id}/open-lessons`} className="course-card class-card">
      <div className="class-cover plain">
        <span className="class-cover-note">
          <Users size={15} /> No month needed
        </span>
        <strong>For every student</strong>
      </div>
      <div className="course-card-body">
        <p className="muted small">
          Lessons that every student of this course can open, for example a welcome lesson.
        </p>
        <div className="row-between small class-card-foot">
          <strong>{plural(topics.length, 'topic')}</strong>
          <strong className="course-card-go">
            Open lessons <ArrowRight size={14} />
          </strong>
        </div>
      </div>
    </Link>
  )
}
