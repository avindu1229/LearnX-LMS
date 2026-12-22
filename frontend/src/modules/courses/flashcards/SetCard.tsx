import { Layers } from 'lucide-react'
import type { SetURLSearchParams } from 'react-router'
import { Badge } from '../../../components/Badge'
import { StaggerItem } from '../../../components/motion/Stagger'
import type { FlashcardSet } from '../api/flashcardsApi'
import { langLabel } from '../materials/materialLook'

/** One set of flashcards. Click it to open it. */
export function SetCard({
  set,
  setParams,
  lecturer,
}: {
  set: FlashcardSet
  setParams: SetURLSearchParams
  lecturer: boolean
}) {
  return (
    <StaggerItem>
      <button
        className="course-card link-btn"
        style={{ width: '100%' }}
        onClick={() => setParams({ set: String(set.id) })}
      >
        <div
          className="course-banner"
          style={{
            background: set.source === 'AI' ? 'linear-gradient(135deg,#7c3aed,#2f54eb)' : undefined,
          }}
        />
        <div className="row-between">
          <span className="badge badge-blue">{set.topicName}</span>
          {set.status !== 'PUBLISHED' ? (
            <Badge value={set.status} />
          ) : set.source === 'AI' ? (
            <span className="badge badge-violet">AI</span>
          ) : null}
        </div>
        <h3>{set.title}</h3>
        <div className="meta">
          <span>
            <Layers size={14} />
            {set.cardCount} cards
          </span>
          <span>{langLabel(set.language)}</span>
          <span>{set.isMine ? 'Mine' : `By ${set.owner.fullName}`}</span>
        </div>
        {!lecturer ? (
          <span className={`badge ${set.dueCount > 0 ? 'badge-amber' : 'badge-green'}`}>
            {set.dueCount > 0 ? `${set.dueCount} to review` : 'All reviewed'}
          </span>
        ) : null}
      </button>
    </StaggerItem>
  )
}
