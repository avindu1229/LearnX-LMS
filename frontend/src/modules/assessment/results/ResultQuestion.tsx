import { CheckCircle2, XCircle } from 'lucide-react'
import { typeLabel } from '../api/questionsApi'
import type { ResultQuestionInfo } from '../api/resultsApi'

/** One question with my answer, the correct answer and the marks. */
export function ResultQuestion({ q }: { q: ResultQuestionInfo }) {
  return (
    <div className={`question${q.isCorrect === true ? ' correct' : q.isCorrect === false ? ' wrong' : ''}`}>
      <div className="row-between">
        <span>
          <span className="q-num">Q{q.orderNo}.</span>{' '}
          <span className="small muted">
            {typeLabel(q.type)} · {q.topicName}
          </span>
        </span>
        <strong>
          {q.marksAwarded} / {q.maxMarks}
        </strong>
      </div>
      <div className="pre-wrap">{q.text}</div>
      <div className="small row">
        {q.isCorrect === true ? (
          <CheckCircle2 size={14} color="var(--green)" />
        ) : q.isCorrect === false ? (
          <XCircle size={14} color="var(--red)" />
        ) : null}
        Your answer:{' '}
        {q.yourAnswer ? (
          <strong className="pre-wrap">{q.yourAnswer}</strong>
        ) : (
          <em className="muted">no answer</em>
        )}
      </div>
      {q.correctAnswer && q.isCorrect === false ? (
        <div className="small">
          Correct answer: <strong>{q.correctAnswer}</strong>
        </div>
      ) : null}
      {q.explanation ? <div className="small muted">{q.explanation}</div> : null}
      {q.feedback ? (
        <div className="small">
          <strong>Feedback:</strong> {q.feedback}
        </div>
      ) : null}
    </div>
  )
}
