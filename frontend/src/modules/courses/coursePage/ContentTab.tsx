import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '../../../components/Button'
import { useApi } from '../../../lib/useApi'
import type { CourseDetail, Topic } from '../api/coursesApi'
import { type Material, materialsApi } from '../api/materialsApi'
import { MaterialViewer } from '../materials/MaterialViewer'
import { AddMaterialModal } from './AddMaterialModal'
import { EditMaterialModal } from './EditMaterialModal'
import { NoTopics } from './NoTopics'
import { type TopicFormState, TopicModal } from './TopicModal'
import { TopicSection } from './TopicSection'
import { useContentActions } from './useContentActions'

/** All topics of the course with their materials. The lecturer can change them, an admin can only look. */
export function ContentTab({
  course,
  manage,
  onChange,
}: {
  course: CourseDetail
  manage: boolean
  onChange: () => void
}) {
  const [params, setParams] = useSearchParams()
  const materials = useApi(() => materialsApi.materials(course.id), [course.id])
  const [adding, setAdding] = useState<Topic | null>(null)
  const [topicForm, setTopicForm] = useState<TopicFormState>({ open: false })
  const [editMaterial, setEditMaterial] = useState<Material | null>(null)
  const viewing = params.get('material') ? Number(params.get('material')) : null
  const byTopic = (t: number) => (materials.data ?? []).filter((m) => m.topicId === t)

  const { move, removeTopic, setMaterialStatus, archive } = useContentActions(course, onChange, materials)

  return (
    <>
      {manage ? (
        <div className="row" style={{ margin: '0.75rem 0' }}>
          <Button onClick={() => setTopicForm({ open: true })}>
            <Plus size={16} /> Add topic
          </Button>
        </div>
      ) : null}
      {course.topics.length === 0 ? <NoTopics manage={manage} /> : null}
      {course.topics.map((t, i) => (
        <TopicSection
          key={t.id}
          topic={t}
          index={i}
          byTopic={byTopic}
          manage={manage}
          move={move}
          setTopicForm={setTopicForm}
          removeTopic={removeTopic}
          setAdding={setAdding}
          setParams={setParams}
          setMaterialStatus={setMaterialStatus}
          setEditMaterial={setEditMaterial}
          archive={archive}
        />
      ))}
      <MaterialViewer id={viewing} student={false} onClose={() => setParams({})} />
      <AddMaterialModal
        adding={adding}
        setAdding={setAdding}
        course={course}
        materials={materials}
        onChange={onChange}
      />
      <TopicModal topicForm={topicForm} setTopicForm={setTopicForm} course={course} onChange={onChange} />
      <EditMaterialModal
        editMaterial={editMaterial}
        setEditMaterial={setEditMaterial}
        course={course}
        materials={materials}
      />
    </>
  )
}
