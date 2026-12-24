import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { SelectField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import type { Subject } from '../api/coursesApi'
import type { PackageKind } from '../api/packagesApi'
import { GradeField } from '../shared/GradeField'
import { ClassCheckboxes } from './ClassCheckboxes'

/** What AssignLecturerModal needs. */
type AssignLecturerModalProps = {
  open: boolean
  subject: Subject
  onClose: () => void
  onAssigned: () => void
}

/** The window to put a lecturer into this course. */
export function AssignLecturerModal({ open, subject, onClose, onAssigned }: AssignLecturerModalProps) {
  const done = () => {
    notify.success('Lecturer assigned. They got a message.')
    onClose()
    onAssigned()
  }
  return (
    <Modal open={open} title={`Assign a lecturer to ${subject.name}`} onClose={onClose}>
      {open ? <AssignForm subjectId={subject.id} onDone={done} /> : null}
    </Modal>
  )
}

/** The lecturer, the grade and the classes. */
function AssignForm({ subjectId, onDone }: { subjectId: number; onDone: () => void }) {
  const lecturers = useApi(courseAdminApi.lecturerOptions, [])
  const [lecturerId, setLecturerId] = useState(0)
  const [grade, setGrade] = useState(0)
  const [classes, setClasses] = useState<PackageKind[]>(['MAIN'])
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await courseAdminApi.assign({ subjectId, lecturerId, grade: grade || null, classes })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <SelectField
        label="Lecturer"
        name="lecturerId"
        required
        value={lecturerId || ''}
        onChange={(e) => setLecturerId(Number(e.target.value))}
      >
        <option value="">Choose who teaches it…</option>
        {(lecturers.data ?? []).map((l) => (
          <option key={l.id} value={l.id}>
            {l.fullName}
          </option>
        ))}
      </SelectField>
      <GradeField value={grade} onChange={(e) => setGrade(Number(e.target.value))} />
      <ClassCheckboxes value={classes} onChange={setClasses} />
      <div className="form-actions">
        <Button type="submit" disabled={classes.length === 0}>
          Assign lecturer
        </Button>
      </div>
    </form>
  )
}
