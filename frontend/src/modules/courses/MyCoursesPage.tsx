import { useCurrentUser } from '../../app/AuthContext'
import { Badge, Card, EmptyState, Loader, PageHeader } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { coursesApi, type CourseSummary } from './api'

export function CourseTable({ courses }: { courses: CourseSummary[] }) {
  if (courses.length === 0) return <EmptyState title="No courses yet" />
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Code</th><th>Course</th><th>Subject</th><th>Lecturer</th><th>Status</th></tr></thead>
        <tbody>
          {courses.map((c) => (
            <tr key={c.id}>
              <td>{c.courseCode}</td>
              <td><strong>{c.title}</strong></td>
              <td>{c.subjectName}</td>
              <td>{c.lecturerName}</td>
              <td><Badge value={c.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Module 2 starter page (owner: M2). */
export function MyCoursesPage() {
  const user = useCurrentUser()
  const state = useApi(coursesApi.mine, [])
  return (
    <>
      <PageHeader title="My courses" subtitle={user.role === 'lecturer' ? 'Courses you teach.' : 'Courses you are enrolled in.'} />
      <Card><Loader state={state}>{(courses) => <CourseTable courses={courses} />}</Loader></Card>
    </>
  )
}

export function MyCoursesWidget() {
  const state = useApi(coursesApi.mine, [])
  return (
    <Card title="My courses">
      <Loader state={state}>
        {(courses) => courses.length === 0 ? <EmptyState title="No courses yet" /> : (
          <ul className="list">
            {courses.slice(0, 5).map((c) => (
              <li key={c.id}><span><strong>{c.courseCode}</strong> {c.title}</span><Badge value={c.status} /></li>
            ))}
          </ul>
        )}
      </Loader>
    </Card>
  )
}
