import { useState } from 'react'
import type { Topic } from '../api/coursesApi'
import type { Material } from '../api/materialsApi'
import { CourseTodo } from './CourseTodo'
import { MaterialButtons } from './MaterialButtons'
import { MaterialRow } from './MaterialRow'
import { TopicButtons } from './TopicButtons'
import type { TopicFormState } from './TopicModal'
import { TopicPanel } from './TopicPanel'
import { topicStatus } from './topicStatus'
import { TopicStops } from './TopicStops'
import type { ContentActions } from './useContentActions'

/** What TopicsBoard needs. */
type TopicsBoardProps = {
  topics: Topic[]
  materials: Material[]
  manage: boolean
  actions: ContentActions
  onOpenMaterial: (id: number) => void
  onTopicForm: (form: TopicFormState) => void
  onAddMaterial: (topic: Topic) => void
  onEditMaterial: (material: Material) => void
}

/** The road of topics on the left, and the open topic on the right. */
export function TopicsBoard(props: TopicsBoardProps) {
  const { topics, materials, manage, actions, onOpenMaterial, onTopicForm, onAddMaterial } = props
  const [clicked, setClicked] = useState<number | null>(null)
  // The first topic is open until the lecturer clicks another one.
  const index = Math.max(
    topics.findIndex((topic) => topic.id === clicked),
    0,
  )
  const open = topics[index]
  const materialsOf = (topicId: number) => materials.filter((m) => m.topicId === topicId)
  const statusOf = (topicId: number) => topicStatus(materialsOf(topicId))
  return (
    <>
      {manage ? <CourseTodo topics={topics} statusOf={statusOf} onOpen={setClicked} /> : null}
      <div className="topics-board">
        <TopicStops
          topics={topics}
          statusOf={statusOf}
          openId={open.id}
          onOpen={setClicked}
          onAdd={manage ? () => onTopicForm({ open: true }) : undefined}
        />
        <TopicPanel
          topic={open}
          number={index + 1}
          onAddMaterial={manage ? () => onAddMaterial(open) : undefined}
          tools={
            manage ? (
              <TopicButtons
                first={index === 0}
                last={index === topics.length - 1}
                onMove={(direction) => {
                  setClicked(open.id)
                  actions.swap(open, topics[index + direction])
                }}
                onRename={() => onTopicForm({ open: true, topic: open })}
                onDelete={() => actions.removeTopic(open)}
              />
            ) : null
          }
        >
          {materialsOf(open.id).length === 0 ? (
            <p className="muted">No materials in this topic yet.</p>
          ) : null}
          {materialsOf(open.id).map((material) => (
            <MaterialRow
              key={material.id}
              material={material}
              onOpen={() => onOpenMaterial(material.id)}
              buttons={
                manage ? (
                  <MaterialButtons
                    material={material}
                    onStatus={(status) => actions.setMaterialStatus(material, status)}
                    onEdit={() => props.onEditMaterial(material)}
                    onRemove={() => actions.archive(material)}
                  />
                ) : null
              }
            />
          ))}
        </TopicPanel>
      </div>
    </>
  )
}
