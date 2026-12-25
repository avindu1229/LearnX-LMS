import { chartColors } from '../../../components/charts/chartStyle'
import type { Mark, MarkKind } from '../api/marksApi'

/** The name and the colour of each kind of mark. A kind always keeps its colour. */
export const markKinds: Record<MarkKind, { label: string; color: string }> = {
  QUIZ: { label: 'Quiz', color: chartColors[0] },
  PAPER: { label: 'Paper', color: chartColors[1] },
  PRACTICE: { label: 'Practice', color: chartColors[2] },
  QUESTION_BANK: { label: 'Question bank', color: chartColors[4] },
  CHALLENGE: { label: 'Challenge', color: chartColors[3] },
}

/** Only the marks of these kinds. */
export const marksOf = (marks: Mark[], ...kinds: MarkKind[]) => marks.filter((mark) => kinds.includes(mark.kind))

/** The average of some marks, as a whole number. */
export const averageOf = (marks: Mark[]) =>
  Math.round(marks.reduce((sum, mark) => sum + mark.percentage, 0) / marks.length)
