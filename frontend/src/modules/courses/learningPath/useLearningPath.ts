import { useApi } from '../../../lib/useApi'
import type { CourseDetail } from '../api/coursesApi'
import { learningPathApi } from '../api/learningPathApi'
import { materialsApi } from '../api/materialsApi'
import type { Stop } from './nextStep'

/** Loads my progress and the materials, and puts them together: one stop for each topic. */
export function useLearningPath(course: CourseDetail) {
  const state = useApi(async () => {
    const [path, materials] = await Promise.all([
      learningPathApi.path(course.id),
      materialsApi.materials(course.id),
    ])
    const stops: Stop[] = []
    for (const topic of course.topics) {
      const progress = path.find((p) => p.topicId === topic.id)
      if (!progress) continue
      stops.push({ topic, progress, materials: materials.filter((m) => m.topicId === topic.id) })
    }
    return stops
  }, [course.id])
  return state
}
