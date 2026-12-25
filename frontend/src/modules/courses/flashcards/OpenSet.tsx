import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { flashcardsApi, type FlashcardSetDetail } from '../api/flashcardsApi'
import { CardPairs } from './CardPairs'
import { EditCards } from './EditCards'
import { SetButtons } from './SetButtons'
import { StudyMode } from './StudyMode'

/** A new empty set has only one sample card, so it opens in the edit form. */
const isNewSet = (set: FlashcardSetDetail) =>
  set.isMine && set.cards.length === 1 && set.cards[0].front === 'Question'

/** One open set: students study it, lecturers check it. */
export function OpenSet({ id, lecturer, onClose }: { id: number; lecturer: boolean; onClose: () => void }) {
  const state = useApi(() => flashcardsApi.flashcardSet(id), [id])
  const [editing, setEditing] = useState(false)
  return (
    <div className={`stack ${lecturer ? '' : 'study-page'}`}>
      <div>
        <Button variant="ghost" onClick={onClose}>
          <ArrowLeft size={16} /> All flashcards
        </Button>
      </div>
      <Loader state={state}>
        {(set) => (
          <>
            <div className="row-between">
              <div>
                <span className="muted small">{set.topicName}</span>
                <h1 className="set-title">{set.title}</h1>
              </div>
              <span className="row">
                {lecturer ? <Badge value={set.status} /> : null}
                <SetButtons
                  set={set}
                  lecturer={lecturer}
                  onEdit={() => setEditing(true)}
                  onPublished={state.reload}
                  onDeleted={onClose}
                />
              </span>
            </div>
            {editing || isNewSet(set) ? (
              <Card title="Edit cards">
                <EditCards
                  set={set}
                  onSaved={(saved) => {
                    state.setData(saved)
                    setEditing(false)
                  }}
                />
              </Card>
            ) : lecturer ? (
              <CardPairs cards={set.cards} />
            ) : (
              <StudyMode cards={set.cards.map((card) => ({ setId: set.id, card }))} onClose={onClose} />
            )}
          </>
        )}
      </Loader>
    </div>
  )
}
