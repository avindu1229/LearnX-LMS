import { SelectField } from '../../../components/FormFields'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'

/** Show only the announcements of one course. With no courses there is nothing to choose. */
export function CourseFilter({ value, onChange }: { value: number; onChange: (courseId: number) => void }) {
  const { data } = useApi(coursesApi.mine, [])
  if (!data?.length) return null
  return (
    <div className="toolbar">
      <SelectField label="Course" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        <option value={0}>All announcements</option>
        {data.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </SelectField>
    </div>
  )
}
