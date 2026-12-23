import type { Difficulty, Lang } from '../api/sharedTypes'

/** What kind of questions the student wants. */
export type PracticeOptions = { questionType: string; difficulty: Difficulty; count: number; language: Lang }

/** The kinds of practice questions. */
export const TYPES = [
  { v: 'MCQ', l: 'Multiple choice' },
  { v: 'TRUE_FALSE', l: 'True / false' },
  { v: 'FILL_BLANK', l: 'Fill the blank' },
  { v: 'SHORT_ANSWER', l: 'Short answer' },
]
