import { CheckCircle2, XCircle } from 'lucide-react'
import type { PracticeQuestion, PracticeQuestionResult } from '../api/practiceApi'

/** Right or wrong, the correct answer and why. */
export function AnswerFeedback({ r, question }: { r: PracticeQuestionResult; question: PracticeQuestion }) {
  return (
    <div className="small">
      <span className="row">
        {r.isCorrect === true ? (
          <>
            <CheckCircle2 size={16} color="var(--green)" /> Correct
          </>
        ) : r.isCorrect === false ? (
          <>
            <XCircle size={16} color="var(--red)" /> Not quite
          </>
        ) : (
          'Compare with the model answer:'
        )}
      </span>
      {r.isCorrect !== true ? (
        <p style={{ margin: '0.3rem 0' }}>
          <strong>Answer:</strong>{' '}
          {question.type === 'MCQ'
            ? question.options?.find((o) => String(o.id) === r.correctAnswer)?.text
            : r.correctAnswer}
        </p>
      ) : null}
      {r.explanation ? (
        <p className="muted" style={{ margin: 0 }}>
          {r.explanation}
        </p>
      ) : null}
    </div>
  )
}
