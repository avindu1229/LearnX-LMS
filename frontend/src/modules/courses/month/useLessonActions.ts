import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { coursesApi, type Topic } from '../api/coursesApi'
import { liveClassesApi } from '../api/liveClassesApi'
import { type Material, materialsApi } from '../api/materialsApi'
import { monthsApi } from '../api/monthsApi'
import type { LessonItem } from './lessonLook'

/** What the lecturer can do with one click: publish, remove, and move or delete a topic. */
export function useLessonActions(courseId: number, onChange: () => void) {
  /** Does one thing, then loads the page again. A problem is shown as a message. */
  const run = async (work: () => Promise<unknown>, done?: string) => {
    try {
      await work()
      if (done) notify.success(done)
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return {
    publish: (m: Material) =>
      run(
        () => materialsApi.updateMaterial(m.id, { ...m, status: 'PUBLISHED' }),
        'Published. Students were notified.',
      ),
    remove: (item: LessonItem) => {
      const title = item.type === 'LIVE' ? item.live.title : item.material.title
      if (!window.confirm(`Remove "${title}"?`)) return
      void run(() =>
        item.type === 'LIVE'
          ? liveClassesApi.remove(item.live.id)
          : materialsApi.archiveMaterial(item.material.id),
      )
    },
    removeTopic: (topic: Topic) => {
      if (
        !window.confirm(
          `Delete the topic "${topic.name}"? Lessons you removed from it are then gone for good.`,
        )
      )
        return
      void run(() => coursesApi.deleteTopic(topic.id), 'Topic deleted.')
    },
    /** Two topics change places in the order of the whole course. */
    swapTopics: (a: Topic, b: Topic) =>
      run(async () => {
        const all = await coursesApi.topics(courseId)
        const ids = all.map((t) => (t.id === a.id ? b.id : t.id === b.id ? a.id : t.id))
        await coursesApi.reorderTopics(courseId, ids)
      }),
    removeMonth: async (id: number) => {
      if (!window.confirm('Delete this month?')) return false
      try {
        await monthsApi.remove(id)
        return true
      } catch (e) {
        notify.error(errorMessage(e))
        return false
      }
    },
  }
}
