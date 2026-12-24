import type { Topic } from '../api/coursesApi'
import type { PathStop } from '../api/learningPathApi'
import type { Material } from '../api/materialsApi'

/** One stop on the page: the topic, my progress and its materials. */
export type Stop = { topic: Topic; progress: PathStop; materials: Material[] }

/** A stop is done when everything is read and I practised once. The third star is extra. */
export const isDone = (stop: Stop) => stop.progress.stars.read && stop.progress.stars.practised

/** The lecturer did not publish anything in this topic yet. */
export const isEmpty = (stop: Stop) => stop.progress.materialCount === 0

/** The student does not have the month of this topic yet. */
export const isLocked = (stop: Stop) => !stop.topic.isOpen

/** The student can learn this topic now. */
export const isReady = (stop: Stop) => !isLocked(stop) && !isEmpty(stop)

/** How many of the three stars I have. */
export const starCount = (stop: Stop) => Object.values(stop.progress.stars).filter(Boolean).length

/** What the student should do now. */
export type NextStep =
  | { kind: 'read'; stop: Stop; material: Material }
  | { kind: 'practise' | 'master'; stop: Stop }
  | { kind: 'finished' }

/**
 * Finds the next step, topic by topic:
 * 1. read the first material that is not done, 2. practise the topic,
 * 3. when all topics are done: get a better score where the third star is missing.
 */
export function findNextStep(stops: Stop[]): NextStep {
  const ready = stops.filter(isReady)
  for (const stop of ready) {
    const material = stop.materials.find((m) => !m.isCompleted)
    if (material) return { kind: 'read', stop, material }
    if (!stop.progress.stars.practised) return { kind: 'practise', stop }
  }
  const almost = ready.find((stop) => !stop.progress.stars.mastered)
  return almost ? { kind: 'master', stop: almost } : { kind: 'finished' }
}

/** The page that starts a practice for this topic. */
export const practiceLink = ({ topic }: Stop) => `/practice?course=${topic.courseId}&topic=${topic.id}`
