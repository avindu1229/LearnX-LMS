import { useState } from 'react'
import { Link } from 'react-router'
import { useCurrentUser } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Loader, PageHeader } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { coursesApi, type CourseSummary } from './api'
import { CreateCoursePanel } from './ManageCoursesPage'

export function CourseTable({ courses }: { courses: CourseSummary[] }) {
  const user = useCurrentUser()
  if (courses.length === 0) return <EmptyState title="No courses yet" />
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Code</th><th>Course</th><th>Subject</th><th>Lecturer</th><th>Status</th><th>Action</th></tr>
        </thead>
        <tbody>
          {courses.map((c) => (
            <tr key={c.id}>
              <td>{c.courseCode}</td>
              <td><strong>{c.title}</strong></td>
              <td>{c.subjectName}</td>
              <td>{c.lecturerName}</td>
              <td><Badge value={c.status} /></td>
              <td>
                <Link to={`/courses/${c.id}`}>
                  {user.role === 'lecturer' ? 'Manage content' : 'Open course'}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Module 2 page (owner: M2). */
export function MyCoursesPage() {
  const user = useCurrentUser()
  const state = useApi(coursesApi.mine, [])
  const [showCreate, setShowCreate] = useState(false)

  return (
    <>
      <PageHeader
        title="My courses"
        subtitle={user.role === 'lecturer' ? 'Courses you teach. Open a course to add materials, live links, recordings and quizzes.' : 'Courses you are enrolled in.'}
        actions={
          user.role === 'lecturer' ? (
            <Button variant={showCreate ? 'secondary' : 'primary'} onClick={() => setShowCreate((v) => !v)}>
              {showCreate ? 'Hide form' : '+ Create course'}
            </Button>
          ) : (
            <Link className="btn btn-secondary" to="/student/register-courses">Browse &amp; register</Link>
          )
        }
      />
      {showCreate && user.role === 'lecturer' ? (
        <CreateCoursePanel onCreated={() => { setShowCreate(false); state.reload() }} />
      ) : null}
      <Card><Loader state={state}>{(courses) => <CourseTable courses={courses} />}</Loader></Card>
    </>
  )
}

export function MyCoursesWidget() {
  const state = useApi(coursesApi.mine, [])
  return (
    <Card title="My courses" actions={<Link to="/courses">See all</Link>}>
      <Loader state={state}>
        {(courses) => courses.length === 0 ? <EmptyState title="No courses yet" /> : (
          <ul className="list">
            {courses.slice(0, 5).map((c) => (
              <li key={c.id}>
                <Link to={`/courses/${c.id}`}><strong>{c.courseCode}</strong> {c.title}</Link>
                <Badge value={c.status} />
              </li>
            ))}
          </ul>
        )}
      </Loader>
    </Card>
  )
}
