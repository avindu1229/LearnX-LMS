import { formatLkr } from '../../../lib/format'
import type { CourseDetail } from '../api/coursesApi'

/** How many topics and students, and the price. */
export function CourseStats({ course }: { course: CourseDetail }) {
  return (
    <div className="stats" style={{ marginBottom: '1rem' }}>
      <div className="stat stat-blue">
        <span className="stat-label">Topics</span>
        <strong className="stat-value">{course.topicCount}</strong>
      </div>
      <div className="stat stat-green">
        <span className="stat-label">Students</span>
        <strong className="stat-value">{course.studentCount}</strong>
      </div>
      <div className="stat stat-amber">
        <span className="stat-label">Monthly fee</span>
        <strong className="stat-value" style={{ fontSize: '1.2rem' }}>
          {course.priceLkr > 0 ? formatLkr(course.priceLkr) : 'Free'}
        </strong>
      </div>
    </div>
  )
}
