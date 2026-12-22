import { BrainCircuit } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '../../../components/Messages'
import { celebrate, notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { flashcardsApi, type FlashcardSetDetail } from '../api/flashcardsApi'
import { MoveButtons, RatingButtons } from './StudyButtons'

/** Shows one card at a time. Click to see the answer, then rate it. */
export function StudyMode({ set }: { set: FlashcardSetDetail }) {
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [reviewed, setReviewed] = useState(0)
  const card = set.cards[i]
  if (!card) return <EmptyState title="This set has no cards" icon={BrainCircuit} />
  const rate = async (rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY') => {
    try {
      await flashcardsApi.review(set.id, card.id, rating)
      const n = reviewed + 1
      setReviewed(n)
      if (n === set.cards.length) {
        celebrate()
        notify.success('Set reviewed! Great work.')
      }
      setFlipped(false)
      setI((i + 1) % set.cards.length)
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <div className="stack">
      <div className="row-between small muted">
        <span>
          Card {i + 1} of {set.cards.length}
        </span>
        <span>{reviewed} reviewed this session</span>
      </div>
      <div
        className={`flashcard ${flipped ? 'flipped' : ''}`}
        onClick={() => setFlipped(!flipped)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') setFlipped(!flipped)
        }}
      >
        <div className="flashcard-inner">
          <div className="flashcard-face">{card.front}</div>
          <div className="flashcard-face flashcard-back">{card.back}</div>
        </div>
      </div>
      <p className="muted small" style={{ textAlign: 'center', margin: 0 }}>
        Click the card to flip it.
      </p>
      {flipped ? (
        <RatingButtons rate={rate} />
      ) : (
        <MoveButtons setFlipped={setFlipped} setI={setI} index={i} set={set} />
      )}
    </div>
  )
}
