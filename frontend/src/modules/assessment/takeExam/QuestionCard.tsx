import type { Dispatch, SetStateAction } from 'react'
import { Card } from '../../../components/Card'
import type { AttemptQuestion } from '../api/takeExamApi'
import { QuestionButtons, QuestionTop } from './QuestionButtons'
import type { Save } from './useSaveAnswer'

/** What QuestionCard needs. */
type QuestionCardProps = {
  index: number
  question: AttemptQuestion
  flag: () => void
  answer: (patch: { optionId?: number; text?: string }, debounce?: boolean) => void
  setIndex: Dispatch<SetStateAction<number>>
  save: Save
  questions: AttemptQuestion[]
  setConfirming: Dispatch<SetStateAction<boolean>>
}

/** The question that the student answers now. */
export function QuestionCard({
  index,
  question,
  flag,
  answer,
  setIndex,
  save,
  questions,
  setConfirming,
}: QuestionCardProps) {
  return (
    <Card>
      <div className="stack">
        <QuestionTop index={index} question={question} flag={flag} />
        <div className="pre-wrap" style={{ fontSize: '1.05rem' }}>
          {question.text}
        </div>
        {question.type === 'MCQ'
          ? question.options?.map((o, i) => (
              <label key={o.id} className={`option${question.answer?.optionId === o.id ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name={`q${question.questionId}`}
                  checked={question.answer?.optionId === o.id}
                  onChange={() => answer({ optionId: o.id })}
                />
                <strong>{String.fromCharCode(65 + i)}.</strong> {o.text}
              </label>
            ))
          : null}
        {question.type === 'TRUE_FALSE'
          ? ['TRUE', 'FALSE'].map((v) => (
              <label key={v} className={`option${question.answer?.text === v ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name={`q${question.questionId}`}
                  checked={question.answer?.text === v}
                  onChange={() => answer({ text: v })}
                />{' '}
                {v === 'TRUE' ? 'True' : 'False'}
              </label>
            ))
          : null}
        {question.type === 'FILL_BLANK' ? (
          <input
            className="input"
            placeholder="Your answer"
            maxLength={200}
            value={question.answer?.text ?? ''}
            onChange={(e) => answer({ text: e.target.value }, true)}
          />
        ) : null}
        {question.type === 'SHORT_ANSWER' || question.type === 'STRUCTURED' || question.type === 'ESSAY' ? (
          <textarea
            className="answer-box"
            placeholder="Write your answer"
            maxLength={10000}
            rows={question.type === 'ESSAY' ? 12 : 6}
            value={question.answer?.text ?? ''}
            onChange={(e) => answer({ text: e.target.value }, true)}
          />
        ) : null}
        <QuestionButtons
          index={index}
          setIndex={setIndex}
          save={save}
          questions={questions}
          setConfirming={setConfirming}
        />
      </div>
    </Card>
  )
}
