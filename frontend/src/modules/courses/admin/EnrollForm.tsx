import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { SelectField, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { usersApi } from '../../identity/api/usersApi'
import { courseAdminApi } from '../api/courseAdminApi'

/** Put a student into a course by hand. */
export function EnrollForm({ onDone }: { onDone: () => void }) {
  const [search, setSearch] = useState('')
  const students = useApi(
    () => usersApi.users({ search, role: 'student', status: 'ACTIVE', page: 1 }),
    [search],
  )
  const courses = useApi(() => courseAdminApi.adminCourses({ status: 'PUBLISHED', page: 1 }), [])
  const [studentId, setStudentId] = useState(0)
  const [courseId, setCourseId] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await courseAdminApi.enroll(studentId, courseId)
      notify.success('Student enrolled and notified.')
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
        name="search"
        placeholder="Name, email or number"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <SelectField
        label="Student"
        value={studentId}
        onChange={(e) => setStudentId(Number(e.target.value))}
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
        value={courseId}
        onChange={(e) => setCourseId(Number(e.target.value))}
        required
      >
        <option value={0}>Choose…</option>
        {(courses.data?.items ?? []).map((c) => (
          <option key={c.id} value={c.id}>
            {c.courseCode} · {c.title}
          </option>
        ))}
      </SelectField>
      <div className="form-actions">
        <Button type="submit" disabled={!studentId || !courseId}>
          Enrol
        </Button>
      </div>
    </form>
  )
}
