import { useParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { StudentCourse } from '../learningPath/StudentCourse'
import { StaffCourse } from './StaffCourse'

/** Module 2: one course. Students get the learning path. The lecturer and the admin get the topics list. */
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
