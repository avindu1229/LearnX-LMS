import { ArrowDown, ArrowUp, ListChecks, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { plural } from '../../../lib/format'
import type { Topic } from '../api/coursesApi'

/** The lecturer's buttons need these functions. */
export type TopicTools = {
  onAdd: () => void
  onEdit: (topic: Topic) => void
  onRemove: (topic: Topic) => void
  onSwap: (a: Topic, b: Topic) => void
}

/** What TopicList needs. `tools` only for the lecturer, `study` only for a student who has the month. */
type TopicListProps = { topics: Topic[]; tools?: TopicTools; study?: boolean }

/** The topics of these lessons. Exams, practice and the AI use the same topics. */
export function TopicList({ topics, tools, study }: TopicListProps) {
  const add = tools ? (
    <button className="chip chip-add" onClick={tools.onAdd}>
      <Plus size={14} /> Add topic
    </button>
  ) : null
  if (topics.length === 0 && !tools) return null
  return (
    <section className="month-topics">
      <div className="row-between">
        <h3>Topics</h3>
        {add}
      </div>
      {topics.length === 0 ? (
        <p className="muted">No topics yet. You can also make one when you add a lesson.</p>
      ) : null}
      <ul className="list">
        {topics.map((topic, i) => (
          <li key={topic.id}>
            <span className="topic-number">{i + 1}</span>
            <div className="list-main">
              <strong>{topic.name}</strong>
              <small className="muted">{topic.description || plural(topic.materialCount, 'lesson')}</small>
            </div>
            {study ? <StudyLinks topic={topic} /> : null}
            {tools ? (
              <Tools topic={topic} before={topics[i - 1]} after={topics[i + 1]} tools={tools} />
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** For a student: practise this topic, or ask the AI about it. Violet means AI. */
function StudyLinks({ topic }: { topic: Topic }) {
  const search = `?course=${topic.courseId}&topic=${topic.id}`
  return (
    <span className="lesson-tools">
      <Link className="chip chip-ai" to={`/practice${search}`}>
        <ListChecks size={14} /> Practise
      </Link>
      <Link className="chip chip-ai" to={`/ask-my-course${search}`}>
        <Sparkles size={14} /> Ask
      </Link>
    </span>
  )
}

/** For the lecturer: move, change or delete a topic. */
function Tools(props: { topic: Topic; before?: Topic; after?: Topic; tools: TopicTools }) {
  const { topic, before, after, tools } = props
  const button = (label: string, icon: ReactNode, onClick: () => void, off = false) => (
    <button
      className="icon-btn"
      title={label}
      aria-label={`${label}: ${topic.name}`}
      disabled={off}
      onClick={onClick}
    >
      {icon}
    </button>
  )
  return (
    <span className="lesson-tools">
      {button('Move up', <ArrowUp size={15} />, () => before && tools.onSwap(topic, before), !before)}
      {button('Move down', <ArrowDown size={15} />, () => after && tools.onSwap(topic, after), !after)}
      {button('Change topic', <Pencil size={15} />, () => tools.onEdit(topic))}
      {button('Delete topic', <Trash2 size={15} />, () => tools.onRemove(topic))}
    </span>
  )
}
