import { Check, Plus } from 'lucide-react'
import type { Topic } from '../api/coursesApi'
import type { TopicStatus } from './topicStatus'

/** The topics as stops on a road, in the same order as the students see them. Click one to open it. */
export function TopicStops({
  topics,
  statusOf,
  openId,
  onOpen,
  onAdd,
}: {
  topics: Topic[]
  statusOf: (topicId: number) => TopicStatus
  openId: number | undefined
  onOpen: (topicId: number) => void
  /** Only the lecturer of the course can add a topic. */
  onAdd?: () => void
}) {
  return (
    <div className="topic-stops">
      {topics.map((topic, i) => {
        const status = statusOf(topic.id)
        const open = topic.id === openId
        return (
          <button
            key={topic.id}
            className={`topic-stop ${status.state} ${open ? 'open' : ''}`}
            aria-current={open}
            onClick={() => onOpen(topic.id)}
          >
            <span className="topic-stop-circle">{i + 1}</span>
            <span className="topic-stop-text">
              <strong>{topic.name}</strong>
              <small>
                {status.state === 'ready' ? <Check size={13} /> : null}
                {status.text}
              </small>
            </span>
          </button>
        )
      })}
      {onAdd ? (
        <button className="topic-stop add" onClick={onAdd}>
          <span className="topic-stop-circle">
            <Plus size={18} />
          </span>
          <span className="topic-stop-text">
            <strong>Add topic</strong>
          </span>
        </button>
      ) : null}
    </div>
  )
}
