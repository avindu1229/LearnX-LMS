import type { Difficulty, Lang } from '../api/sharedTypes'
import type { Choice } from '../shared/Choices'

/** What kind of questions the student wants. */
export type PracticeOptions = { questionType: string; difficulty: Difficulty; count: number; language: Lang }

/** A new practice starts with these. */
export const firstOptions: PracticeOptions = {
  questionType: 'MCQ',
  difficulty: 'EASY',
  count: 5,
  language: 'EN',
}

/** The kinds of practice questions. */
export const typeChoices: Choice<string>[] = [
  { value: 'MCQ', label: 'Multiple choice' },
  { value: 'TRUE_FALSE', label: 'True or false' },
  { value: 'FILL_BLANK', label: 'Fill the blank' },
  { value: 'SHORT_ANSWER', label: 'Short answer', hint: 'you check it yourself' },
]

/** How hard the questions are. */
export const levelChoices: Choice<Difficulty>[] = [
  { value: 'EASY', label: 'Easy' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HARD', label: 'Hard' },
]

/** How many questions. */
export const countChoices: Choice<number>[] = [3, 5, 10].map((n) => ({ value: n, label: n }))

/** The score in percent for the third star. The server has the same number in LearningPathRules.cs. */
export const starScore = 80
