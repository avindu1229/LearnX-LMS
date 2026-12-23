import type { Dispatch, SetStateAction } from 'react'
import { TextField } from '../../../components/FormFields'
import type { PracticeQuestion, PracticeQuestionResult, PracticeResult } from '../api/practiceApi'
import { AnswerFeedback } from './AnswerFeedback'
import type { PracticeAnswer } from './usePracticeAnswers'

/** What PracticeQuestionCard needs. */
type PracticeQuestionCardProps = {
  question: PracticeQuestion
  r: PracticeQuestionResult | undefined
  i: number
  a: PracticeAnswer
  result: PracticeResult | null
  setAnswers: Dispatch<SetStateAction<Record<number, PracticeAnswer>>>
  answers: Record<number, PracticeAnswer>
}

/** One question with its answer options. */
export function PracticeQuestionCard({
  question,
  r,
  i,
  a,
  result,
  setAnswers,
  answers,
}: PracticeQuestionCardProps) {
  return (
    <div
      className={`question ${r ? (r.isCorrect === true ? 'correct' : r.isCorrect === false ? 'wrong' : '') : ''}`}
    >
      <div className="row">
        <span className="q-num">Q{i + 1}</span>
        <strong>{question.text}</strong>
      </div>
      {question.type === 'MCQ'
        ? (question.options ?? []).map((o) => (
            <label key={o.id} className={`option ${a.optionId === o.id ? 'selected' : ''}`}>
              <input
                type="radio"
                name={`q${question.id}`}
                disabled={!!result}
                checked={a.optionId === o.id}
                onChange={() => setAnswers({ ...answers, [question.id]: { optionId: o.id } })}
              />
              {o.text}
            </label>
          ))
        : null}
      {question.type === 'TRUE_FALSE'
        ? ['TRUE', 'FALSE'].map((v) => (
            <label key={v} className={`option ${a.text === v ? 'selected' : ''}`}>
              <input
                type="radio"
                name={`q${question.id}`}
                disabled={!!result}
                checked={a.text === v}
                onChange={() => setAnswers({ ...answers, [question.id]: { text: v } })}
              />
              {v === 'TRUE' ? 'True' : 'False'}
            </label>
          ))
        : null}
      {question.type === 'FILL_BLANK' || question.type === 'SHORT_ANSWER' ? (
        <TextField
          label="Your answer"
          name={`a${question.id}`}
          disabled={!!result}
          value={a.text ?? ''}
          onChange={(e) => setAnswers({ ...answers, [question.id]: { text: e.target.value } })}
        />
      ) : null}
      {r ? <AnswerFeedback r={r} question={question} /> : null}
    </div>
  )
}
