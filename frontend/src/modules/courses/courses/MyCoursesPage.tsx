import { BookOpen, Store } from 'lucide-react'
import { Link } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { learningPathApi } from '../api/learningPathApi'
import { LiveClassesCard } from '../liveClasses/LiveClassesCard'
import { ArchivedCourses } from './ArchivedCourses'
import { CourseCard } from './CourseCard'

/** Module 2: "My courses" for students (enrolled) and lecturers (teaching). Only an admin adds courses. */
export function MyCoursesPage() {
  const lecturer = useCurrentUser().role === 'lecturer'
  const state = useApi(coursesApi.mine, [])
  // Only students have progress in a course.
  const progress = useApi(() => (lecturer ? Promise.resolve([]) : learningPathApi.progress()), [lecturer])
  return (
    <>
      <PageHeader
        title="My courses"
        subtitle={
          lecturer
            ? 'The courses you teach. Open one to add months, prices and lessons.'
            : 'The courses you joined. Open one to see its lessons.'
        }
        actions={
          lecturer ? null : (
            <Link className="btn btn-secondary" to="/student/register-courses">
              <Store size={16} /> Course marketplace
            </Link>
          )
        }
      />
      {lecturer ? null : <LiveClassesCard />}
      <Loader state={state}>
        {(courses) =>
          courses.length === 0 ? (
            <NoCourses lecturer={lecturer} />
          ) : (
            <Stagger className="course-grid">
              {courses.map((c) => (
                <StaggerItem key={c.id}>
                  <CourseCard
                    c={c}
                    lecturer={lecturer}
                    progress={progress.data?.find((p) => p.courseId === c.id)}
                  />
                </StaggerItem>
              ))}
            </Stagger>
          )
        }
      </Loader>
      {lecturer ? <ArchivedCourses /> : null}
    </>
  )
}

/** Shown while there are no courses. A lecturer waits for the admin, a student can join one. */
function NoCourses({ lecturer }: { lecturer: boolean }) {
  return (
    <Card>
      <EmptyState title="No courses yet" icon={BookOpen}>
        {lecturer ? (
          'An admin assigns you to a course. You get a message when it is ready.'
        ) : (
          <>
            Go to the <Link to="/student/register-courses">Course marketplace</Link> to find your first
            course. After you pay, an admin checks your receipt, and the course shows here.
          </>
        )}
      </EmptyState>
    </Card>
  )
}
