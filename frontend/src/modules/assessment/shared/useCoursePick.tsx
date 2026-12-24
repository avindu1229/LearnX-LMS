import { useState } from 'react'
import { SelectField } from '../../../components/FormFields'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'

/** Course drop-down for lecturer pages. Picks the first course by default. */
export function useCoursePick(initial = 0) {
  const courses = useApi(coursesApi.mine, [])
  const [courseId, setCourseId] = useState(initial)
  const cid = courseId || courses.data?.[0]?.id || 0
  const picker = (
    <SelectField label="Course" value={cid} onChange={(e) => setCourseId(Number(e.target.value))}>
      {(courses.data ?? []).map((c) => (
        <option key={c.id} value={c.id}>
          {c.title}
        </option>
      ))}
    </SelectField>
  )
  return { courses, cid, picker }
}
