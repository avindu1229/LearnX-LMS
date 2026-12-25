import type { ReactNode } from 'react'
import { LessonList } from './LessonList'
import { type LessonItem, lessonLook } from './lessonLook'

/** What TopicLessons needs. It gives the same values to each list. */
type TopicLessonsProps = {
  items: LessonItem[]
  locked: boolean
  onOpen: (materialId: number) => void
  buttons?: (item: LessonItem) => ReactNode
}

/** Everything in one topic, in groups: first the videos, then the tutes, then the papers. */
export function TopicLessons({ items, ...rest }: TopicLessonsProps) {
  if (items.length === 0) return <LessonList items={items} {...rest} />
  const groups = (['RECORDING', 'TUTE', 'PAPER'] as const).map((type) => ({
    type,
    list: items.filter((item) => item.type === type),
  }))
  return groups
    .filter(({ list }) => list.length > 0)
    .map(({ type, list }) => {
      const { icon: Icon, many, tone } = lessonLook[type]
      return (
        <section key={type} className="lesson-group">
          <h3 className={tone}>
            <Icon size={17} /> {many} <small>{list.length}</small>
          </h3>
          <LessonList items={list} inTopic {...rest} />
        </section>
      )
    })
}
