import { BookOpen, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { learningPathApi } from '../api/learningPathApi'
import { LiveClassesCard } from '../liveClasses/LiveClassesCard'
import { AddCourseCard } from './AddCourseCard'
import { CourseCard } from './CourseCard'
import { CourseForm } from './CourseForm'

/** Module 2: "My courses" for students (enrolled) and lecturers (teaching). */
export function MyCoursesPage() {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const state = useApi(coursesApi.mine, [])
  const [creating, setCreating] = useState(false)
  const lecturer = user.role === 'lecturer'
  // Only students have progress in a course.
  const progress = useApi(() => (lecturer ? Promise.resolve([]) : learningPathApi.progress()), [lecturer])
  return (
    <>
      <PageHeader
        title="My courses"
        subtitle={
          lecturer
            ? 'Courses you teach. Open one to manage topics, materials and students.'
            : 'Open a course and follow your learning path.'
        }
        actions={
          lecturer ? (
            <Button onClick={() => setCreating(true)}>
              <Plus size={16} /> New course
            </Button>
          ) : (
            <Link className="btn btn-secondary" to="/student/register-courses">
              Find more courses
            </Link>
          )
        }
      />
      {lecturer ? null : <LiveClassesCard />}
      <Loader state={state}>
        {(courses) =>
          courses.length === 0 ? (
            <Card>
              <EmptyState title="No courses yet" icon={BookOpen}>
                {lecturer ? (
                  'Create your first course to start adding topics and materials.'
                ) : (
                  <>
                    Browse the <Link to="/student/register-courses">course marketplace</Link> to join a
                    course.
                  </>
                )}
              </EmptyState>
            </Card>
          ) : (
            <Stagger className="course-grid">
              {lecturer ? (
                <StaggerItem>
                  <AddCourseCard text="Any subject, any grade" onClick={() => setCreating(true)} />
                </StaggerItem>
              ) : null}
              {courses.map((c) => (
                <StaggerItem key={c.id}>
                  <CourseCard c={c} progress={progress.data?.find((p) => p.courseId === c.id)} />
                </StaggerItem>
              ))}
            </Stagger>
          )
        }
      </Loader>
      <Modal open={creating} title="New course" onClose={() => setCreating(false)} wide>
        <CourseForm
          save={async (input) => {
            const course = await coursesApi.create(input)
            navigate(`/courses/${course.id}`)
          }}
        />
      </Modal>
    </>
  )
}
