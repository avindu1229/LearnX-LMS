import { Trash2 } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { notify } from '../../../lib/notify'
import { type ApiState, errorMessage } from '../../../lib/useApi'
import { flashcardsApi, type FlashcardSetDetail } from '../api/flashcardsApi'

/** What SetButtons needs. */
type SetButtonsProps = {
  set: FlashcardSetDetail
  setEditing: Dispatch<SetStateAction<boolean>>
  lecturer: boolean
  state: ApiState<FlashcardSetDetail>
  onChanged: () => void
}

/** Edit, publish or delete a set. */
export function SetButtons({ set, setEditing, lecturer, state, onChanged }: SetButtonsProps) {
  return (
    <span className="row">
      {set.isMine ? (
        <Button variant="secondary" className="btn-sm" onClick={() => setEditing(true)}>
          Edit cards
        </Button>
      ) : null}
      {lecturer && set.isMine && set.status !== 'PUBLISHED' ? (
        <Button
          className="btn-sm"
          onClick={async () => {
            try {
              await flashcardsApi.publishFlashcards(set.id)
              notify.success('Published. Students were notified.')
              state.reload()
              onChanged()
            } catch (e) {
              notify.error(errorMessage(e))
            }
          }}
        >
          Approve & publish
        </Button>
      ) : null}
      {set.isMine ? (
        <button
          className="icon-btn"
          aria-label="Delete set"
          onClick={async () => {
            if (!window.confirm('Delete this set?')) return
            await flashcardsApi.deleteFlashcards(set.id)
            onChanged()
            window.history.back()
          }}
        >
          <Trash2 size={15} />
        </button>
      ) : null}
    </span>
  )
}
