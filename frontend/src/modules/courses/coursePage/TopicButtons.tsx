import { ArrowDown, ArrowUp, Pencil, Trash2, Upload } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import type { Topic } from '../api/coursesApi'
import type { TopicFormState } from './TopicModal'

/** What TopicButtons needs. */
type TopicButtonsProps = {
  move: (index: number, dir: -1 | 1) => Promise<void>
  index: number
  setTopicForm: Dispatch<SetStateAction<TopicFormState>>
  topic: Topic
  removeTopic: (t: Topic) => Promise<void>
  setAdding: Dispatch<SetStateAction<Topic | null>>
}

/** Move, rename or delete a topic, or add a material to it. */
export function TopicButtons({
  move,
  index,
  setTopicForm,
  topic,
  removeTopic,
  setAdding,
}: TopicButtonsProps) {
  return (
    <span className="row" onClick={(e) => e.preventDefault()}>
      <button className="icon-btn" aria-label="Move up" onClick={() => move(index, -1)}>
        <ArrowUp size={15} />
      </button>
      <button className="icon-btn" aria-label="Move down" onClick={() => move(index, 1)}>
        <ArrowDown size={15} />
      </button>
      <button
        className="icon-btn"
        aria-label="Rename topic"
        onClick={() => setTopicForm({ open: true, topic: topic })}
      >
        <Pencil size={15} />
      </button>
      <button className="icon-btn" aria-label="Delete topic" onClick={() => removeTopic(topic)}>
        <Trash2 size={15} />
      </button>
      <Button className="btn-sm" onClick={() => setAdding(topic)}>
        <Upload size={14} /> Add material
      </Button>
    </span>
  )
}
