import { CheckCircle2, CircleAlert } from 'lucide-react'
import type { Topic } from '../api/coursesApi'
import type { TopicStatus } from './topicStatus'

/** Tells the lecturer what is missing: empty topics and drafts. Click one to open that topic. */
export function CourseTodo({
  topics,
  statusOf,
  onOpen,
}: {
  topics: Topic[]
  statusOf: (topicId: number) => TopicStatus
  onOpen: (topicId: number) => void
}) {
  const ready = topics.filter((topic) => statusOf(topic.id).state === 'ready').length
  const todo = topics.filter((topic) => statusOf(topic.id).state === 'empty' || statusOf(topic.id).drafts > 0)
  if (todo.length === 0)
    return (
      <p className="course-todo done">
        <CheckCircle2 size={18} /> Everything is published. Students can learn all your topics.
      </p>
    )
  return (
    <div className="course-todo">
      <CircleAlert size={18} />
      <strong>
        Students can learn {ready} of {topics.length} topics.
      </strong>
      {todo.map((topic) => (
        <button key={topic.id} className="chip" onClick={() => onOpen(topic.id)}>
          {topic.name}
          <small>{statusOf(topic.id).state === 'empty' ? 'add materials' : 'publish the draft'}</small>
        </button>
      ))}
    </div>
  )
}
