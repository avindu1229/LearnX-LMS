import { CheckCircle2 } from 'lucide-react'
import { Badge } from '../../../components/Badge'
import { type Question, typeLabel } from '../api/questionsApi'

/** One question as the lecturer sees it (with the answer). */
export function QuestionView({ q, actions }: { q: Question; actions?: React.ReactNode }) {
  return (
    <div className="question">
      <div className="row-between">
        <div className="row small">
          <Badge value={q.status} />
          <Badge value={q.difficulty} />
          <span className="muted">
            {typeLabel(q.type)} · {q.marks} marks · {q.topicName}
          </span>
          {q.source === 'AI' ? <Badge value="AI" label="AI draft" /> : null}
        </div>
        <div className="row">{actions}</div>
      </div>
      <div className="pre-wrap">{q.text}</div>
      {q.options?.map((o) => (
        <div key={o.id} className={`option${o.isCorrect ? ' selected' : ''}`}>
          {o.isCorrect ? <CheckCircle2 size={16} /> : <span style={{ width: 16 }} />}
          {o.text}
        </div>
      ))}
      {q.type === 'TRUE_FALSE' ? (
        <div className="small">
          Answer: <strong>{q.correctAnswer === 'TRUE' ? 'True' : 'False'}</strong>
        </div>
      ) : null}
      {q.type === 'FILL_BLANK' ? (
        <div className="small">
          Accepted: <strong>{q.acceptedAnswers?.join(' / ')}</strong>
        </div>
      ) : null}
      {q.modelAnswer ? <div className="small muted">Marking guide: {q.modelAnswer}</div> : null}
      {q.rejectReason && q.status === 'REJECTED' ? (
        <div className="small" style={{ color: 'var(--red)' }}>
          Rejected: {q.rejectReason}
        </div>
      ) : null}
    </div>
  )
}
