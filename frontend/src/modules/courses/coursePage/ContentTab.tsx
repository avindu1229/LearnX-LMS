import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import type { CourseDetail, Topic } from '../api/coursesApi'
import { type Material, materialsApi } from '../api/materialsApi'
import { packagesApi } from '../api/packagesApi'
import { MaterialViewer } from '../materials/MaterialViewer'
import { type ClassChoice, ClassPicker, inClass } from '../shared/ClassPicker'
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
  const classes = useApi(() => packagesApi.packages(course.id), [course.id])
  // Which class is on the page: theory, revision, paper, or all of them.
  const [chosen, setChosen] = useState<ClassChoice>('all')
  const topics = course.topics.filter((topic) => inClass(topic, chosen))
  const actions = useContentActions(course, onChange, materials)
  // The windows that can be open: add a material, add or rename a topic, change a material.
  const [adding, setAdding] = useState<Topic | null>(null)
  const [topicForm, setTopicForm] = useState<TopicFormState>({ open: false })
  const [editMaterial, setEditMaterial] = useState<Material | null>(null)

  return (
    <>
      <ClassPicker classes={classes.data ?? []} topics={course.topics} value={chosen} onChange={setChosen} />
      {topics.length === 0 ? (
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
              key={chosen}
              topics={topics}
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
      <TopicModal
        topicForm={topicForm}
        setTopicForm={setTopicForm}
        course={course}
        packageId={chosen === 'all' ? 0 : chosen}
        onChange={onChange}
      />
      <EditMaterialModal
        editMaterial={editMaterial}
        setEditMaterial={setEditMaterial}
        course={course}
        materials={materials}
      />
    </>
  )
}
