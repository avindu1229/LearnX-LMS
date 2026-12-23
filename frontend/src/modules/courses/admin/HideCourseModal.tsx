import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextArea } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { plural } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import type { CourseSummary } from '../api/coursesApi'

/** What HideCourseModal needs. Without a course the window is closed. */
type HideCourseModalProps = { course: CourseSummary | null; onClose: () => void; onHidden: () => void }

/** Asks the admin why the course must be hidden. */
export function HideCourseModal({ course, onClose, onHidden }: HideCourseModalProps) {
  return (
    <Modal open={course !== null} title={`Hide ${course?.title ?? 'course'}`} onClose={onClose}>
      {course ? (
        <HideForm
          course={course}
          onHidden={() => {
            onClose()
            onHidden()
          }}
        />
      ) : null}
    </Modal>
  )
}

/** The reason and the button. */
function HideForm({ course, onHidden }: { course: CourseSummary; onHidden: () => void }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await courseAdminApi.hide(course.id, reason)
      notify.success('Course hidden. The lecturer was told.')
      onHidden()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <Alert kind="info">
        {plural(course.studentCount, 'student')} will not see this course until you show it again. Nothing is
        deleted.
      </Alert>
      <TextArea
        label="Reason (the lecturer can read this)"
        name="reason"
        required
        minLength={5}
        maxLength={300}
        rows={3}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <div className="form-actions">
        <Button type="submit" variant="danger">
          Hide course
        </Button>
      </div>
    </form>
  )
}
