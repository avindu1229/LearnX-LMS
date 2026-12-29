import type { Dispatch, SetStateAction } from 'react'
import { Modal } from '../../../components/Modal'
import type { ApiState } from '../../../lib/useApi'
import type { Paged } from '../../courses/api/sharedTypes'
import type { Question } from '../api/questionsApi'
import { QuestionForm } from './QuestionForm'

/** What EditQuestionModal needs. */
type EditQuestionModalProps = {
  editing: Question | 'new' | null
  setEditing: Dispatch<SetStateAction<Question | 'new' | null>>
  courseId: number
  list: ApiState<Paged<Question> | null>
  onSaved?: () => void
}

/** The window for a new or changed question. */
export function EditQuestionModal({ editing, setEditing, courseId, list, onSaved }: EditQuestionModalProps) {
  return (
    <Modal
      open={editing !== null}
      wide
      title={editing === 'new' ? 'New question' : 'Edit question'}
      onClose={() => setEditing(null)}
    >
      {editing ? (
        <QuestionForm
          courseId={courseId}
          question={editing === 'new' ? undefined : editing}
          onSaved={() => {
            setEditing(null)
            list.reload()
            onSaved?.()
          }}
        />
      ) : null}
    </Modal>
  )
}
