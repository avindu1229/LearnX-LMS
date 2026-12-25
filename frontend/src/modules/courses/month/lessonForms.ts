import { type LessonItem, toDateInput } from './lessonLook'
import type { OpenForm } from './LessonWindow'

/** The form to change this lesson. A live class has its own form. */
export const changeForm = (item: LessonItem): OpenForm =>
  item.type === 'LIVE' ? { show: 'live', live: item.live } : { show: 'edit', material: item.material }

/** The form to add the recording of a live class, with its title and date filled in. */
export const recordingForm = (item: LessonItem): OpenForm => ({
  show: 'add',
  type: 'RECORDING',
  title: item.type === 'LIVE' ? item.live.title : item.material.title,
  date: toDateInput(item.date),
})
