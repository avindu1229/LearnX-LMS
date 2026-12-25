import { ArrowDown, ArrowUp, ListChecks, Pencil, Sparkles, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { MoreMenu } from '../../../components/MoreMenu'
import type { Topic } from '../api/coursesApi'

/** The lecturer's menu needs these functions. */
export type TopicTools = {
  onEdit: (topic: Topic) => void
  onRemove: (topic: Topic) => void
  onSwap: (a: Topic, b: Topic) => void
}

/** What TopicHead needs. `tools` only for the lecturer, `study` only for a student who has the month. */
type TopicHeadProps = { topic: Topic; topics: Topic[]; tools?: TopicTools; study: boolean }

/** The top of the chosen topic: its name, and what you can do with it. */
export function TopicHead({ topic, topics, tools, study }: TopicHeadProps) {
  return (
    <div className="topic-head">
      <div className="topic-head-name">
        <h2>{topic.name}</h2>
        {tools ? <TopicMenu topic={topic} topics={topics} tools={tools} /> : null}
      </div>
      {topic.description ? <p className="muted">{topic.description}</p> : null}
      {study ? <StudyLinks topic={topic} /> : null}
    </div>
  )
}

/** For a student: practise this topic, or ask the AI about it. Violet means AI. */
function StudyLinks({ topic }: { topic: Topic }) {
  const search = `?course=${topic.courseId}&topic=${topic.id}`
  return (
    <span className="study-links">
      <Link className="chip chip-ai" to={`/practice${search}`}>
        <ListChecks size={14} /> Practise this topic
      </Link>
      <Link className="chip chip-ai" to={`/ask-my-course${search}`}>
        <Sparkles size={14} /> Ask about it
      </Link>
    </span>
  )
}

/** For the lecturer: a small menu to change, move or delete the topic. */
function TopicMenu({ topic, topics, tools }: { topic: Topic; topics: Topic[]; tools: TopicTools }) {
  const place = topics.findIndex((item) => item.id === topic.id)
  const before = topics[place - 1]
  const after = topics[place + 1]
  return (
    <MoreMenu
      name={topic.name}
      actions={[
        { label: 'Change topic', icon: Pencil, onClick: () => tools.onEdit(topic) },
        {
          label: 'Move up',
          icon: ArrowUp,
          disabled: !before,
          onClick: () => before && tools.onSwap(topic, before),
        },
        {
          label: 'Move down',
          icon: ArrowDown,
          disabled: !after,
          onClick: () => after && tools.onSwap(topic, after),
        },
        { label: 'Delete topic', icon: Trash2, onClick: () => tools.onRemove(topic) },
      ]}
    />
  )
}
