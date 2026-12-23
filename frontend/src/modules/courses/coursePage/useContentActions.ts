import { notify } from '../../../lib/notify'
import { type ApiState, errorMessage } from '../../../lib/useApi'
import { type CourseDetail, coursesApi, type Topic } from '../api/coursesApi'
import { type Material, materialsApi } from '../api/materialsApi'

/** Move and delete topics, and publish or archive materials. */
export function useContentActions(
  course: CourseDetail,
  onChange: () => void,
  materials: ApiState<Material[]>,
) {
  /** Two topics change places. They can be far apart when the page shows only one class. */
  const swap = async (a: Topic, b: Topic) => {
    const ids = course.topics.map((t) => (t.id === a.id ? b.id : t.id === b.id ? a.id : t.id))
    try {
      await coursesApi.reorderTopics(course.id, ids)
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const removeTopic = async (t: Topic) => {
    if (!window.confirm(`Delete topic "${t.name}"?`)) return
    try {
      await coursesApi.deleteTopic(t.id)
      notify.success('Topic deleted.')
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const setMaterialStatus = async (m: Material, status: string) => {
    try {
      await materialsApi.updateMaterial(m.id, {
        title: m.title,
        description: m.description,
        topicId: m.topicId,
        language: m.language,
        status,
      })
      notify.success(status === 'PUBLISHED' ? 'Published. Students were notified.' : 'Saved.')
      materials.reload()
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const archive = async (m: Material) => {
    if (!window.confirm(`Remove "${m.title}" for students? It is kept in the history.`)) return
    try {
      await materialsApi.archiveMaterial(m.id)
      materials.reload()
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return { swap, removeTopic, setMaterialStatus, archive }
}

/** Everything that useContentActions gives back. */
export type ContentActions = ReturnType<typeof useContentActions>
