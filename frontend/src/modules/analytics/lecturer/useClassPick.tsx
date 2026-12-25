import { useSearchParams } from 'react-router'
import type { ApiState } from '../../../lib/useApi'
import { useApi } from '../../../lib/useApi'
import { classApi, type LecturerCourseRow } from '../api/classApi'
import '../styles/hero.css'

/** The chosen class, all classes and the drop-down to change the class. */
export type ClassPick = {
  courses: ApiState<LecturerCourseRow[]>
  course?: LecturerCourseRow
  cid: number
  picker: React.ReactNode
}

/**
 * The class of a lecturer page. It is kept in the address (?course=1), so a link opens the right class.
 * Without it, the first class that has results is shown.
 */
export function useClassPick(): ClassPick {
  const [params, setParams] = useSearchParams()
  const courses = useApi(classApi.lecturerOverview, [])
  const list = courses.data ?? []
  const asked = list.find((c) => c.courseId === Number(params.get('course')))
  const course = asked ?? list.find((c) => c.classAverage != null) ?? list[0]
  const cid = course?.courseId ?? 0
  const picker = (
    <div className="m4-chips m4-course">
      <select aria-label="Course" value={cid} onChange={(e) => setParams({ course: e.target.value })}>
        {list.map((c) => (
          <option key={c.courseId} value={c.courseId}>
            {c.title}
          </option>
        ))}
      </select>
    </div>
  )
  return { courses, course, cid, picker }
}
