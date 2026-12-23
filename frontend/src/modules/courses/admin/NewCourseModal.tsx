import { useState } from 'react'
import { SelectField } from '../../../components/FormFields'
import { Modal } from '../../../components/Modal'
import { notify } from '../../../lib/notify'
import { useApi } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import { CourseForm } from '../courses/CourseForm'

/** What NewCourseModal needs. `subjectId` is the subject that the admin is looking at. */
type NewCourseModalProps = { open: boolean; subjectId?: number; onClose: () => void; onCreated: () => void }

/** The admin chooses a lecturer and opens a new course. The lecturer adds the content later. */
export function NewCourseModal({ open, subjectId, onClose, onCreated }: NewCourseModalProps) {
  const lecturers = useApi(courseAdminApi.lecturerOptions, [])
  const [lecturerId, setLecturerId] = useState(0)
  const close = () => {
    setLecturerId(0)
    onClose()
  }
  return (
    <Modal open={open} title="New course" onClose={close} wide>
      <CourseForm
        subjectId={subjectId}
        save={async (course) => {
          await courseAdminApi.create(lecturerId, course)
          notify.success('Course created. The lecturer can now add topics and materials.')
          close()
          onCreated()
        }}
      >
        <SelectField
          label="Lecturer"
          name="lecturerId"
          value={lecturerId || ''}
          onChange={(e) => setLecturerId(Number(e.target.value))}
          required
        >
          <option value="">Choose who teaches it…</option>
          {(lecturers.data ?? []).map((l) => (
            <option key={l.id} value={l.id}>
              {l.fullName}
            </option>
          ))}
        </SelectField>
      </CourseForm>
    </Modal>
  )
}
