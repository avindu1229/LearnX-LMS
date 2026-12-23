import { CalendarClock, FileQuestion, FileText, type LucideIcon, Video } from 'lucide-react'
import type { LessonsData } from '../api/monthsApi'
import type { LiveClass } from '../api/liveClassesApi'
import type { LessonType, Material } from '../api/materialsApi'

/** The four types of lessons on a month page. */
export type ItemType = LessonType | 'LIVE'

/** The name, icon and colour of each type. The colour is a class in lesson-cards.css. */
export const lessonLook: Record<ItemType, { name: string; many: string; icon: LucideIcon; tone: string }> = {
  LIVE: { name: 'Live class', many: 'Live classes', icon: CalendarClock, tone: 'tone-live' },
  RECORDING: { name: 'Recording', many: 'Recordings', icon: Video, tone: 'tone-recording' },
  TUTE: { name: 'Tute', many: 'Tutes', icon: FileText, tone: 'tone-tute' },
  PAPER: { name: 'Paper', many: 'Papers', icon: FileQuestion, tone: 'tone-paper' },
}

/** One card on the month page: a material or a live class, with its date. */
export type LessonItem =
  | { type: LessonType; date: Date; material: Material }
  | { type: 'LIVE'; date: Date; live: LiveClass }

/** Tutes, papers, recordings and live classes in one list, in the order of their dates. */
export function lessonItems(data: LessonsData): LessonItem[] {
  const materials = data.lessons.map(
    (material): LessonItem => ({
      type: material.lessonType,
      date: new Date(`${material.lessonDate}T00:00`),
      material,
    }),
  )
  const live = data.liveClasses.map(
    (item): LessonItem => ({ type: 'LIVE', date: new Date(item.startsAt), live: item }),
  )
  return [...materials, ...live].sort((a, b) => a.date.getTime() - b.date.getTime())
}

/** A date for a date field, like 2026-12-24. */
export const toDateInput = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/** The date a new lesson starts with: today, or the first day of the month when today is in another month. */
export function startDate(period?: string) {
  const today = toDateInput(new Date())
  return !period || today.startsWith(period) ? today : `${period}-01`
}
