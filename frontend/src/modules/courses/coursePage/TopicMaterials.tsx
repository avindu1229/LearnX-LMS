import type { Dispatch, SetStateAction } from 'react'
import type { SetURLSearchParams } from 'react-router'
import type { Topic } from '../api/coursesApi'
import type { Material } from '../api/materialsApi'
import { kindIcon } from '../materials/materialLook'
import { MaterialRow } from './MaterialRow'

/** What TopicMaterials needs. */
type TopicMaterialsProps = {
  topic: Topic
  byTopic: (t: number) => Material[]
  setParams: SetURLSearchParams
  manage: boolean
  setMaterialStatus: (m: Material, status: string) => Promise<void>
  setEditMaterial: Dispatch<SetStateAction<Material | null>>
  archive: (m: Material) => Promise<void>
}

/** The materials inside one topic. */
export function TopicMaterials({
  topic,
  byTopic,
  setParams,
  manage,
  setMaterialStatus,
  setEditMaterial,
  archive,
}: TopicMaterialsProps) {
  return (
    <div className="topic-body">
      {topic.description ? (
        <p className="muted" style={{ margin: 0 }}>
          {topic.description}
        </p>
      ) : null}
      {byTopic(topic.id).length === 0 ? (
        <span className="muted small">No materials in this topic yet.</span>
      ) : null}
      {byTopic(topic.id).map((m) => {
        const Icon = kindIcon[m.kind]
        return (
          <MaterialRow
            key={m.id}
            material={m}
            Icon={Icon}
            setParams={setParams}
            manage={manage}
            setMaterialStatus={setMaterialStatus}
            setEditMaterial={setEditMaterial}
            archive={archive}
          />
        )
      })}
    </div>
  )
}
