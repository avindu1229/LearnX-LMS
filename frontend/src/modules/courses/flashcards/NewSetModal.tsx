import type { Dispatch, SetStateAction } from 'react'
import type { SetURLSearchParams } from 'react-router'
import { Modal } from '../../../components/Modal'
import type { ApiState } from '../../../lib/useApi'
import type { FlashcardSet } from '../api/flashcardsApi'
import { NewSetForm } from './NewSetForm'

/** What NewSetModal needs. */
type NewSetModalProps = {
  creating: boolean
  setCreating: Dispatch<SetStateAction<boolean>>
  courseId: number
  sets: ApiState<FlashcardSet[]>
  setParams: SetURLSearchParams
}

/** The window for a new set. */
export function NewSetModal({ creating, setCreating, courseId, sets, setParams }: NewSetModalProps) {
  return (
    <Modal open={creating} title="New flashcard set" onClose={() => setCreating(false)} wide>
      {creating ? (
        <NewSetForm
          courseId={courseId}
          onCreated={(s) => {
            setCreating(false)
            sets.reload()
            setParams({ set: String(s.id) })
          }}
        />
      ) : null}
    </Modal>
  )
}
