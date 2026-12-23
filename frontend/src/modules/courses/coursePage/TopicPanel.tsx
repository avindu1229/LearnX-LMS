import { Plus } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import type { Topic } from '../api/coursesApi'
import { TopicMonth } from '../shared/TopicMonth'

/** The open topic: its name, the buttons to change it, and its materials. */
export function TopicPanel({
  topic,
  number,
  tools,
  onAddMaterial,
  children,
}: {
  topic: Topic
  number: number
  tools?: ReactNode
  /** Only the lecturer of the course can add a material. */
  onAddMaterial?: () => void
  children: ReactNode
}) {
  return (
    <motion.section
      key={topic.id}
      className="card stop-panel"
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="row-between">
        <span className="muted small">
          Topic {number} <TopicMonth topic={topic} />
        </span>
        {tools}
      </div>
      <h2>{topic.name}</h2>
      {topic.description ? <p className="muted">{topic.description}</p> : null}
      {children}
      {onAddMaterial ? (
        <button className="add-material" onClick={onAddMaterial}>
          <Plus size={18} />
          <span>
            <strong>Add material</strong>
            <small>A file, a note, a link or a recording</small>
          </span>
        </button>
      ) : null}
    </motion.section>
  )
}
