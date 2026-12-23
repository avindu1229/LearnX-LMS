import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Exam, type ExamQuestion, examsApi } from '../api/examsApi'
import type { AutoPick } from './AutoPickCard'

/** Save, move and auto-pick the questions of an exam. */
export function useExamQuestionActions(
  exam: Exam,
  onChange: () => void,
  questions: ExamQuestion[],
  auto: AutoPick,
) {
  const save = async (list: { questionId: number; marks?: number }[]) => {
    try {
      await examsApi.setExamQuestions(exam.id, list)
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const current = questions.map((q) => ({ questionId: q.questionId, marks: q.marks }))
  const move = (i: number, d: number) => {
    const l = [...current]
    ;[l[i], l[i + d]] = [l[i + d], l[i]]
    void save(l)
  }
  const autoPick = async () => {
    try {
      const r = await examsApi.suggest(exam.id, {
        count: auto.count,
        distribution: { EASY: auto.EASY, MEDIUM: auto.MEDIUM, HARD: auto.HARD },
      })
      const have = new Set(current.map((c) => c.questionId))
      await save([
        ...current,
        ...r.questions.filter((q) => !have.has(q.id)).map((q) => ({ questionId: q.id })),
      ])
      const short = Object.entries(r.shortBy).filter(([, n]) => n > 0)
      notify.success(
        `Added ${r.questions.length} questions${short.length ? `; not enough ${short.map(([k, n]) => `${k.toLowerCase()} (${n} short)`).join(', ')}` : ''}`,
      )
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return { save, current, move, autoPick }
}
