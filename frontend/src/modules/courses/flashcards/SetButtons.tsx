import { Pencil, Send, Trash2 } from 'lucide-react'
import { Button } from '../../../components/Button'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { flashcardsApi, type FlashcardSetDetail } from '../api/flashcardsApi'

/** What SetButtons needs. */
type SetButtonsProps = {
  set: FlashcardSetDetail
  lecturer: boolean
  onEdit: () => void
  onPublished: () => void
  onDeleted: () => void
}

/** Edit, publish or delete a set. Only the owner of the set sees these buttons. */
export function SetButtons({ set, lecturer, onEdit, onPublished, onDeleted }: SetButtonsProps) {
  if (!set.isMine) return null

  const publish = async () => {
    try {
      await flashcardsApi.publishFlashcards(set.id)
      notify.success('Published. Students were notified.')
      onPublished()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const remove = async () => {
    if (!window.confirm('Delete this set?')) return
    try {
      await flashcardsApi.deleteFlashcards(set.id)
      onDeleted()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <>
      <Button variant="secondary" onClick={onEdit}>
        <Pencil size={15} /> Edit cards
      </Button>
      {lecturer && set.status !== 'PUBLISHED' ? (
        <Button onClick={publish}>
          <Send size={15} /> Approve and publish
        </Button>
      ) : null}
      <button className="icon-btn" aria-label="Delete set" onClick={remove}>
        <Trash2 size={16} />
      </button>
    </>
  )
}
