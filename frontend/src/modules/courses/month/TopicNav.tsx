import { CheckCircle2, LayoutList, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { plural } from '../../../lib/format'
import type { LessonsData } from '../api/monthsApi'

/** What TopicNav needs. `chosen` is empty for all lessons. Only the lecturer gets `onAdd`. */
type TopicNavProps = {
  data: LessonsData
  student: boolean
  chosen?: number
  onChoose: (topicId: number | null) => void
  onAdd?: () => void
}

/** The topics of the month as a list. A click on a topic shows its content next to the list. */
export function TopicNav({ data, student, chosen, onChoose, onAdd }: TopicNavProps) {
  const button = (id: number | null, sign: ReactNode, name: string, text: string) => (
    <button
      key={id ?? 'all'}
      type="button"
      className={(chosen ?? null) === id ? 'on' : ''}
      aria-pressed={(chosen ?? null) === id}
      onClick={() => onChoose(id)}
    >
      <span className="topic-number">{sign}</span>
      <span>
        <strong>{name}</strong>
        <small>{text}</small>
      </span>
    </button>
  )
  return (
    <nav className="card topic-nav" aria-label="Topics">
      <h2>Topics</h2>
      <div className="topic-nav-list">
        {button(
          null,
          <LayoutList size={16} />,
          'All lessons',
          `${data.lessons.length + data.liveClasses.length} by date`,
        )}
        {data.topics.map((topic, i) => {
          const lessons = data.lessons.filter((lesson) => lesson.topicId === topic.id)
          const done = lessons.filter((lesson) => lesson.isCompleted).length
          const finished = lessons.length > 0 && done === lessons.length
          return button(
            topic.id,
            finished ? <CheckCircle2 size={18} aria-label="Done" /> : i + 1,
            topic.name,
            student && done > 0 ? `${done} of ${lessons.length} done` : plural(lessons.length, 'lesson'),
          )
        })}
        {onAdd ? (
          <button type="button" className="topic-nav-add" onClick={onAdd}>
            <Plus size={16} /> Add topic
          </button>
        ) : null}
      </div>
    </nav>
  )
}
