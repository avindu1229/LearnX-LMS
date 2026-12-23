import { FileText } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'
import { LessonCard } from './LessonCard'
import type { LessonItem } from './lessonLook'
import { LiveCard } from './LiveCard'

/** What LessonGrid needs. */
type LessonGridProps = {
  items: LessonItem[]
  /** The month is not open for this student. */
  locked: boolean
  onOpen: (materialId: number) => void
  /** The buttons of the lecturer for one lesson. */
  buttons?: (item: LessonItem) => ReactNode
}

/** The lessons as cards, in the order of their dates. */
export function LessonGrid({ items, locked, onOpen, buttons }: LessonGridProps) {
  if (items.length === 0)
    return (
      <Card>
        <EmptyState title="Nothing here yet" icon={FileText}>
          {buttons
            ? 'Use the buttons above to add the first lesson.'
            : 'Your lecturer has not added this yet.'}
        </EmptyState>
      </Card>
    )
  return (
    <div className="lesson-grid">
      {items.map((item) =>
        item.type === 'LIVE' ? (
          <LiveCard
            key={`live-${item.live.id}`}
            live={item.live}
            date={item.date}
            buttons={buttons?.(item)}
          />
        ) : (
          <LessonCard
            key={item.material.id}
            material={item.material}
            date={item.date}
            locked={locked}
            onOpen={() => onOpen(item.material.id)}
            buttons={buttons?.(item)}
          />
        ),
      )}
    </div>
  )
}
