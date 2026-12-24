import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { errorMessage } from '../../../lib/useApi'
import { coursesApi, type Subject } from '../api/coursesApi'

/** What SubjectModal needs. With a subject it changes that one, without one it adds a new one. */
type SubjectModalProps = {
  open: boolean
  subject?: Subject
  onClose: () => void
  onSaved: (subject: Subject) => void
}

/** The window to add or rename a course, for example Physics. */
export function SubjectModal({ open, subject, onClose, onSaved }: SubjectModalProps) {
  return (
    <Modal open={open} title={subject ? 'Edit course' : 'New course'} onClose={onClose}>
      {open ? <SubjectForm subject={subject} onSaved={onSaved} /> : null}
    </Modal>
  )
}

/** The name and the description of the course. */
function SubjectForm({ subject, onSaved }: Pick<SubjectModalProps, 'subject' | 'onSaved'>) {
  const [name, setName] = useState(subject?.name ?? '')
  const [description, setDescription] = useState(subject?.description ?? '')
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const input = { name, description }
    try {
      onSaved(
        subject ? await coursesApi.updateSubject(subject.id, input) : await coursesApi.createSubject(input),
      )
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <TextField
        label="Course name"
        name="name"
        required
        minLength={2}
        maxLength={100}
        placeholder="Physics"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label="Description"
        name="description"
        maxLength={500}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <div className="form-actions">
        <Button type="submit">{subject ? 'Save course' : 'Create course'}</Button>
      </div>
    </form>
  )
}
