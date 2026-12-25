import { Badge } from '../../../components/Badge'
import { StaggerItem } from '../../../components/motion/Stagger'
import { plural } from '../../../lib/format'
import type { FlashcardSet } from '../api/flashcardsApi'
import { langLabel } from '../materials/materialLook'
import { courseColors } from '../shared/courseLook'

/** One set. It looks like a small pile of cards. Every topic has its own colour. */
export function SetCard({
  set,
  lecturer,
  onOpen,
}: {
  set: FlashcardSet
  lecturer: boolean
  onOpen: () => void
}) {
  const color = courseColors[set.topicId % courseColors.length]
  return (
    <StaggerItem>
      <button className="deck" style={{ '--cover': color } as React.CSSProperties} onClick={onOpen}>
        <span className="deck-top">
          <small>{set.topicName}</small>
          <strong>{set.title}</strong>
        </span>
        <span className="deck-info">
          <span>
            {plural(set.cardCount, 'card')} · {langLabel(set.language)}
          </span>
          <span className="muted small">{set.isMine ? 'Made by me' : `By ${set.owner.fullName}`}</span>
        </span>
        <span className="deck-badges">
          {set.source === 'AI' ? <span className="badge badge-violet">AI</span> : null}
          {lecturer ? <Badge value={set.status} /> : <DueBadge count={set.dueCount} />}
        </span>
      </button>
    </StaggerItem>
  )
}

/** How many cards of this set are for today. */
function DueBadge({ count }: { count: number }) {
  return count > 0 ? (
    <span className="badge badge-amber">{count} for today</span>
  ) : (
    <span className="badge badge-green">Done for today</span>
  )
}
