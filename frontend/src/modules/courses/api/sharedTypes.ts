/** EN = English, SI = Sinhala, BI = both. */
export type Lang = 'EN' | 'SI' | 'BI'

/** How hard a question is. */
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD'

/** The languages with the names that people see. */
export const LANGS: { value: Lang; label: string }[] = [
  { value: 'EN', label: 'English' },
  { value: 'SI', label: 'සිංහල' },
  { value: 'BI', label: 'Singlish' },
]

/** One page of a long list. */
export interface Paged<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

/** The id and name of a person. */
export interface PersonRef {
  id: number
  fullName: string
}

/** Something to study for a topic. */
export interface LearningResource {
  kind: string
  id: number
  title: string
  language: Lang
  link: string
}
