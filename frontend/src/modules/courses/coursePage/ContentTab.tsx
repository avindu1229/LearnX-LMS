import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import type { CourseDetail, Topic } from '../api/coursesApi'
import { type Material, materialsApi } from '../api/materialsApi'
import { MaterialViewer } from '../materials/MaterialViewer'
import { AddMaterialModal } from './AddMaterialModal'
import { EditMaterialModal } from './EditMaterialModal'
import { NoTopics } from './NoTopics'
import { type TopicFormState, TopicModal } from './TopicModal'
import { TopicsBoard } from './TopicsBoard'
import { useContentActions } from './useContentActions'

/** The topics and materials of a course. The lecturer can change them, an admin can only look. */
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
  const actions = useContentActions(course, onChange, materials)
  // The windows that can be open: add a material, add or rename a topic, change a material.
  const [adding, setAdding] = useState<Topic | null>(null)
  const [topicForm, setTopicForm] = useState<TopicFormState>({ open: false })
  const [editMaterial, setEditMaterial] = useState<Material | null>(null)

  return (
    <>
      {course.topics.length === 0 ? (
        <>
          <NoTopics manage={manage} />
          {manage ? (
            <Button onClick={() => setTopicForm({ open: true })}>
              <Plus size={16} /> Add the first topic
            </Button>
          ) : null}
        </>
      ) : (
        <Loader state={materials}>
          {(list) => (
            <TopicsBoard
              topics={course.topics}
              materials={list}
              manage={manage}
              actions={actions}
              onOpenMaterial={(id) => setParams({ material: String(id) })}
              onTopicForm={setTopicForm}
              onAddMaterial={setAdding}
              onEditMaterial={setEditMaterial}
            />
          )}
        </Loader>
      )}
      <MaterialViewer
        id={Number(params.get('material')) || null}
        student={false}
        onClose={() => setParams({})}
      />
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
