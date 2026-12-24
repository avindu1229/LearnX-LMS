import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { SelectField, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { usersApi } from '../../identity/api/usersApi'
import { courseAdminApi } from '../api/courseAdminApi'
import { packagesApi } from '../api/packagesApi'
import { type OpenChoice, OpenWhat, thisMonth } from './OpenWhat'

/** Activate a course for a student by hand: one month, or the whole course. */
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
  const [what, setWhat] = useState<OpenChoice>(thisMonth)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      if (what.what === 'course') await courseAdminApi.enroll(studentId, courseId)
      else if (what.packageId) await packagesApi.openMonth(studentId, what.packageId, what.period)
      else await packagesApi.activateMonth(studentId, courseId, what.period)
      notify.success('Activated. The student got a message.')
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <Alert kind="info">
        For a receipt you got on WhatsApp: choose the student, the course and the month. If the message has a
        number like REG-2026-00001, activate that order on the Payment verification page.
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
            {s.fullName} ({s.studentNumber}) · {s.email}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Course"
        name="courseId"
        value={courseId}
        onChange={(e) => {
          setCourseId(Number(e.target.value))
          setWhat({ ...what, packageId: 0 })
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
          Activate
        </Button>
      </div>
    </form>
  )
}
