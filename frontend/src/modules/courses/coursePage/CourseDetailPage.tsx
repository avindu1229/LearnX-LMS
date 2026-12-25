import { useParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { StudentCourse } from '../learningPath/StudentCourse'
import { StaffCourse } from './StaffCourse'

/** Module 2: one course. Students, and the lecturer or an admin, each get their own page with class cards. */
export function CourseDetailPage() {
  const user = useCurrentUser()
  const { courseId } = useParams()
  const id = Number(courseId)
  const course = useApi(() => coursesApi.course(id), [id])
  return (
    <Loader state={course}>
      {(c) =>
        user.role === 'student' ? (
          <StudentCourse course={c} />
        ) : (
          <StaffCourse course={c} onChange={course.reload} />
        )
      }
    </Loader>
  )
}
