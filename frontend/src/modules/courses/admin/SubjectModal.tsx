import { type Dispatch, type FormEvent, type SetStateAction, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { type ApiState, errorMessage } from '../../../lib/useApi'
import { coursesApi, type Subject } from '../api/coursesApi'

/** If the subject window is open. With a subject it edits, without one it adds. */
export type SubjectFormState = { open: boolean; subject?: Subject }

/** The window to add or change a subject. */
export function SubjectModal({
  subjectForm,
  setSubjectForm,
  subjects,
}: {
  subjectForm: SubjectFormState
  setSubjectForm: Dispatch<SetStateAction<SubjectFormState>>
  subjects: ApiState<Subject[]>
}) {
  return (
    <Modal
      open={subjectForm.open}
      title={subjectForm.subject ? 'Edit subject' : 'New subject'}
      onClose={() => setSubjectForm({ open: false })}
    >
      {subjectForm.open ? (
        <SubjectForm
          subject={subjectForm.subject}
          onSaved={() => {
            setSubjectForm({ open: false })
            subjects.reload()
          }}
        />
      ) : null}
    </Modal>
  )
}

/** The name and description of a subject. */
function SubjectForm({ subject, onSaved }: { subject?: Subject; onSaved: () => void }) {
  const [name, setName] = useState(subject?.name ?? '')
  const [description, setDescription] = useState(subject?.description ?? '')
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      if (subject) await coursesApi.updateSubject(subject.id, { name, description })
      else await coursesApi.createSubject({ name, description })
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <TextField
        label="Name"
        name="name"
        required
        minLength={2}
        maxLength={100}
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
        <Button type="submit">Save subject</Button>
      </div>
    </form>
  )
}
