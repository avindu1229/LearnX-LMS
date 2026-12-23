import type { SetURLSearchParams } from 'react-router'
import { Modal } from '../../../components/Modal'
import type { ApiState } from '../../../lib/useApi'
import type { FlashcardSet } from '../api/flashcardsApi'
import { SetView } from './SetView'

/** What OpenSetModal needs. */
type OpenSetModalProps = {
  openId: number | null
  setParams: SetURLSearchParams
  sets: ApiState<FlashcardSet[]>
  lecturer: boolean
}

/** The window that shows one set. */
export function OpenSetModal({ openId, setParams, sets, lecturer }: OpenSetModalProps) {
  return (
    <Modal
      open={openId !== null}
      title="Flashcards"
      onClose={() => {
        setParams({})
        sets.reload()
      }}
      wide
    >
      {openId ? <SetView id={openId} lecturer={lecturer} onChanged={sets.reload} /> : null}
    </Modal>
  )
}
