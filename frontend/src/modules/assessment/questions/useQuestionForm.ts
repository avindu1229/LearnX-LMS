import { useState } from 'react'
import { notify } from '../../../lib/notify'
import { type ApiState, errorMessage } from '../../../lib/useApi'
import type { Topic } from '../../courses/api/coursesApi'
import { type Question, type QuestionInput, questionsApi } from '../api/questionsApi'

/** A new question starts with these values. */
const emptyInput = (topicId: number): QuestionInput => ({
  topicId,
  type: 'MCQ',
  difficulty: 'EASY',
  marks: 1,
  language: 'EN',
  text: '',
  options: [
    { text: '', isCorrect: true },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
  ],
  correctAnswer: 'TRUE',
  acceptedAnswers: [''],
  modelAnswer: '',
  explanation: '',
})

/** Keeps what the lecturer types, and saves it. */
export function useQuestionForm(
  question: Question | undefined,
  topics: ApiState<Topic[]>,
  courseId: number,
  onSaved: (q: Question) => void,
) {
  const [v, setV] = useState<QuestionInput>(() =>
    question
      ? {
          ...question,
          explanation: question.explanation ?? '',
          modelAnswer: question.modelAnswer ?? '',
          options:
            question.options?.map((o) => ({ text: o.text, isCorrect: o.isCorrect })) ?? emptyInput(0).options,
          acceptedAnswers: question.acceptedAnswers?.length ? question.acceptedAnswers : [''],
          correctAnswer: question.correctAnswer ?? 'TRUE',
        }
      : emptyInput(0),
  )
  const [busy, setBusy] = useState(false)
  const topicId = v.topicId || topics.data?.[0]?.id || 0
  const set = (patch: Partial<QuestionInput>) => setV({ ...v, ...patch })

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const body: QuestionInput = {
      ...v,
      topicId,
      options: v.type === 'MCQ' ? v.options : undefined,
      correctAnswer: v.type === 'TRUE_FALSE' ? v.correctAnswer : undefined,
      acceptedAnswers: v.type === 'FILL_BLANK' ? v.acceptedAnswers?.filter((a) => a.trim()) : undefined,
    }
    try {
      const saved = question
        ? await questionsApi.updateQuestion(question.id, body)
        : await questionsApi.createQuestion(courseId, body)
      notify.success(question ? 'Question updated (back to draft for review)' : 'Question saved as a draft')
      onSaved(saved)
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return { v, busy, topicId, set, save }
}
