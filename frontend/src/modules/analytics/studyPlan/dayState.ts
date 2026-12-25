import type { StudyTask } from '../api/studyPlanApi'
import { todayText } from '../shared/dates'

/** Green when done, purple when the day is still to come, red when it is today or late and not done. */
export type DayState = 'done' | 'upcoming' | 'open'

/** The words for each colour, so nobody has to know the colours. */
export const stateLabel: Record<DayState, string> = { done: 'Done', upcoming: 'Upcoming', open: 'Not done' }

/** The colour of one task. */
export function taskState(task: StudyTask): DayState {
  if (task.status === 'DONE') return 'done'
  return task.date > todayText() ? 'upcoming' : 'open'
}

/** The colour of a day. It is green only when every task is done. */
export function dayState(day: string, tasks: StudyTask[]): DayState {
  if (tasks.every((task) => task.status === 'DONE')) return 'done'
  return day > todayText() ? 'upcoming' : 'open'
}
