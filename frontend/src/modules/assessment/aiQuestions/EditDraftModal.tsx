import type { Dispatch, SetStateAction } from 'react'
import { Modal } from '../../../components/Modal'
import type { Question } from '../api/questionsApi'
import { QuestionForm } from '../questions/QuestionForm'

/** What EditDraftModal needs. */
type EditDraftModalProps = {
  editing: Question | null
  setEditing: Dispatch<SetStateAction<Question | null>>
  courseId: number
  setDrafts: Dispatch<SetStateAction<Question[]>>
  drafts: Question[]
}

/** Change an AI question before it is approved. */
export function EditDraftModal({ editing, setEditing, courseId, setDrafts, drafts }: EditDraftModalProps) {
  return (
    <Modal open={!!editing} wide title="Edit AI draft" onClose={() => setEditing(null)}>
      {editing ? (
        <QuestionForm
          courseId={courseId}
          question={editing}
          onSaved={(u) => {
            setDrafts(drafts.map((d) => (d.id === u.id ? u : d)))
            setEditing(null)
          }}
        />
      ) : null}
    </Modal>
  )
}
