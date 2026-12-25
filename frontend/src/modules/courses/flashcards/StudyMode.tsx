import { BrainCircuit } from 'lucide-react'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'
import { FlipCard } from './FlipCard'
import { RatingButtons } from './RatingButtons'
import { StudyDone } from './StudyDone'
import { type StudyCard, useStudy } from './useStudy'

/** Shows one card at a time. Turn it, then say how well you knew it. */
export function StudyMode({ cards, onClose }: { cards: StudyCard[]; onClose: () => void }) {
  const study = useStudy(cards)
  if (cards.length === 0)
    return (
      <Card>
        <EmptyState title="Nothing to study here now" icon={BrainCircuit} />
      </Card>
    )
  if (!study.current) return <StudyDone total={cards.length} forgotten={study.forgotten} onClose={onClose} />
  return (
    <section className="study">
      <div className="study-progress">
        <span className="study-bar">
          <i style={{ width: `${(100 * study.known) / cards.length}%` }} />
        </span>
        <strong>
          {study.known} of {cards.length}
        </strong>
      </div>
      <FlipCard
        key={study.current.card.id}
        card={study.current.card}
        flipped={study.flipped}
        onFlip={study.flip}
      />
      {study.flipped ? (
        <RatingButtons onRate={study.rate} />
      ) : (
        <div className="study-hint">
          <span className="muted">Think of the answer, then click the card.</span>
          {cards.length - study.known > 1 ? (
            <button className="link-btn" onClick={study.skip}>
              Skip for now
            </button>
          ) : null}
        </div>
      )}
    </section>
  )
}
