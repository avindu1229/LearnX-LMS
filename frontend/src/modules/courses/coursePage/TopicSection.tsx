import type { Dispatch, SetStateAction } from 'react'
import type { SetURLSearchParams } from 'react-router'
import { plural } from '../../../lib/format'
import type { Topic } from '../api/coursesApi'
import type { Material } from '../api/materialsApi'
import { TopicButtons } from './TopicButtons'
import { TopicMaterials } from './TopicMaterials'
import type { TopicFormState } from './TopicModal'

/** What TopicSection needs. */
type TopicSectionProps = {
  topic: Topic
  index: number
  byTopic: (t: number) => Material[]
  manage: boolean
  move: (index: number, dir: -1 | 1) => Promise<void>
  setTopicForm: Dispatch<SetStateAction<TopicFormState>>
  removeTopic: (t: Topic) => Promise<void>
  setAdding: Dispatch<SetStateAction<Topic | null>>
  setParams: SetURLSearchParams
  setMaterialStatus: (m: Material, status: string) => Promise<void>
  setEditMaterial: Dispatch<SetStateAction<Material | null>>
  archive: (m: Material) => Promise<void>
}

/** One topic. Click it to open or close it. */
export function TopicSection({
  topic,
  index,
  byTopic,
  manage,
  move,
  setTopicForm,
  removeTopic,
  setAdding,
  setParams,
  setMaterialStatus,
  setEditMaterial,
  archive,
}: TopicSectionProps) {
  return (
    <details className="topic" open={index === 0}>
      <summary>
        <span className="row">
          <span className="q-num">{index + 1}</span>
          {topic.name}
          <span className="muted small">{plural(byTopic(topic.id).length, 'material')}</span>
        </span>
        {manage ? (
          <TopicButtons
            move={move}
            index={index}
            setTopicForm={setTopicForm}
            topic={topic}
            removeTopic={removeTopic}
            setAdding={setAdding}
          />
        ) : null}
      </summary>
      <TopicMaterials
        topic={topic}
        byTopic={byTopic}
        setParams={setParams}
        manage={manage}
        setMaterialStatus={setMaterialStatus}
        setEditMaterial={setEditMaterial}
        archive={archive}
      />
    </details>
  )
}
