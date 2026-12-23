import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { SelectField, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { usersApi } from '../../identity/api/usersApi'
import { courseAdminApi } from '../api/courseAdminApi'
import { packagesApi } from '../api/packagesApi'
import { type OpenChoice, OpenWhat } from './OpenWhat'

/** Put a student into a course by hand: the whole course, or only one month. */
export function EnrollForm({ onDone }: { onDone: () => void }) {
  const [search, setSearch] = useState('')
  const students = useApi(
    () => usersApi.users({ search, role: 'student', status: 'ACTIVE', page: 1 }),
    [search],
  )
  const courses = useApi(
    () => courseAdminApi.adminCourses({ status: 'PUBLISHED', page: 1, pageSize: 100 }),
    [],
  )
  const [chosenId, setChosenId] = useState(0)
  // A new search can take the chosen student off the list. Then nobody is chosen any more.
  const studentId = students.data?.items.some((s) => s.id === chosenId) ? chosenId : 0
  const [courseId, setCourseId] = useState(0)
  const [what, setWhat] = useState<OpenChoice>({ packageId: 0, period: '' })
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      if (what.packageId) await packagesApi.openMonth(studentId, what.packageId, what.period)
      else await courseAdminApi.enroll(studentId, courseId)
      notify.success('Saved. The student got a message.')
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <Alert kind="info">
        Normally students join by paying. Use this for scholarships, testing or special cases.
      </Alert>
      <TextField
        label="Find student"
        name="studentSearch"
        placeholder="Name, email or number"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <SelectField
        label="Student"
        name="studentId"
        value={studentId}
        onChange={(e) => setChosenId(Number(e.target.value))}
        required
      >
        <option value={0}>Choose…</option>
        {(students.data?.items ?? []).map((s) => (
          <option key={s.id} value={s.id}>
            {s.fullName} ({s.studentNumber})
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Course"
        name="courseId"
        value={courseId}
        onChange={(e) => {
          setCourseId(Number(e.target.value))
          setWhat({ packageId: 0, period: '' })
        }}
        required
      >
        <option value={0}>Choose…</option>
        {(courses.data?.items ?? []).map((c) => (
          <option key={c.id} value={c.id}>
            {c.title} · {c.lecturer.fullName}
          </option>
        ))}
      </SelectField>
      {courseId ? <OpenWhat key={courseId} courseId={courseId} value={what} onChange={setWhat} /> : null}
      <div className="form-actions">
        <Button type="submit" disabled={!studentId || !courseId}>
          Enrol
        </Button>
      </div>
    </form>
  )
}
