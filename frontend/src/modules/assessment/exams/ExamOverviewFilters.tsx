import { SelectField, TextField } from '../../../components/FormFields'
import type { CourseSummary } from '../../courses/api/coursesApi'

/** Search and scope controls for the lecturer's exam list. */
export function ExamOverviewFilters({
  searchText,
  onSearch,
  courseId,
  onCourse,
  status,
  onStatus,
  courses,
}: {
  searchText: string
  onSearch: (value: string) => void
  courseId: number
  onCourse: (value: number) => void
  status: string
  onStatus: (value: string) => void
  courses: CourseSummary[]
}) {
  return (
    <div className="form-row">
      <TextField
        label="Search exam"
        placeholder="Search exam"
        type="search"
        value={searchText}
        onChange={(event) => onSearch(event.target.value)}
      />
      <SelectField label="Course" value={courseId} onChange={(event) => onCourse(Number(event.target.value))}>
        <option value={0}>All courses</option>
        {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
      </SelectField>
      <SelectField label="Status" value={status} onChange={(event) => onStatus(event.target.value)}>
        <option value="">All statuses</option>
        <option value="DRAFT">Draft</option>
        <option value="SCHEDULED">Scheduled</option>
        <option value="CANCELLED">Cancelled</option>
        <option value="ARCHIVED">Archived</option>
      </SelectField>
    </div>
  )
}
