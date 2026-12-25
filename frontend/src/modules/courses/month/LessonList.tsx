import type { ReactNode } from 'react'
import { LessonCard } from './LessonCard'
import type { LessonItem } from './lessonLook'
import { LiveCard } from './LiveCard'

/** What LessonList needs. */
type LessonListProps = {
  items: LessonItem[]
  /** The month is not open for this student. */
  locked: boolean
  onOpen: (materialId: number) => void
  /** The list shows one type of one topic. */
  inTopic?: boolean
  /** The buttons of the lecturer for one lesson. */
  buttons?: (item: LessonItem) => ReactNode
}

/** The lessons as a list, in the order of their dates. */
export function LessonList({ items, locked, onOpen, inTopic, buttons }: LessonListProps) {
  if (items.length === 0)
    return (
      <p className="month-empty">
        {buttons
          ? 'No lessons yet. Click "Add lesson" and choose the date first.'
          : 'Your lecturer has not added this yet.'}
      </p>
    )
  return (
    <div className="lesson-list">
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
            inTopic={inTopic}
            onOpen={() => onOpen(item.material.id)}
            buttons={buttons?.(item)}
          />
        ),
      )}
    </div>
  )
}
