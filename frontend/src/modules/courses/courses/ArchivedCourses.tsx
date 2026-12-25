import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { CourseCard } from './CourseCard'

/** The lecturer's archived courses, so none of them gets lost. Open one to put it back. */
export function ArchivedCourses() {
  const { data } = useApi(coursesApi.archived, [])
  if (!data?.length) return null
  return (
    <section className="archived-courses">
      <h2>Archived courses</h2>
      <p className="muted">Students cannot see these. Open one to put it back.</p>
      <div className="course-grid">
        {data.map((course) => (
          <CourseCard key={course.id} c={course} lecturer />
        ))}
      </div>
    </section>
  )
}
