import { CheckCircle2, XCircle } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Badge } from '../../../components/Badge'
import type { MarkingAnswer } from '../api/markingTypes'
import { isObjective, typeLabel } from '../api/questionsApi'
import { MarksAndComment } from './MarksAndComment'
import type { MarkInput } from './useMarks'

/** What AnswerToMark needs. */
type AnswerToMarkProps = {
  answer: MarkingAnswer
  released: boolean
  marks: Record<number, MarkInput>
  setMarks: Dispatch<SetStateAction<Record<number, MarkInput>>>
}

/** One question: the student's answer next to the model answer. */
export function AnswerToMark({ answer, released, marks, setMarks }: AnswerToMarkProps) {
  return (
    <div
      className={`question${answer.needsMarking ? '' : isObjective(answer.type) ? (answer.marksAwarded === answer.maxMarks ? ' correct' : ' wrong') : ''}`}
    >
      <div className="row-between">
        <span>
          <span className="q-num">Q{answer.orderNo}.</span>{' '}
          <span className="small muted">
            {typeLabel(answer.type)} · {answer.topicName} · {answer.maxMarks} marks
          </span>
        </span>
        {answer.needsMarking ? (
          <Badge value="PENDING" label="Needs marking" />
        ) : isObjective(answer.type) ? (
          <Badge value="AI" label="Auto-marked" />
        ) : null}
      </div>
      <div className="pre-wrap">{answer.text}</div>
      <div className="small">
        <strong>Student's answer:</strong>{' '}
        {answer.studentAnswer ? (
          <span className="pre-wrap">{answer.studentAnswer}</span>
        ) : (
          <em className="muted">No answer</em>
        )}
      </div>
      {answer.correctAnswer ? (
        <div className="small row">
          {answer.marksAwarded === answer.maxMarks ? (
            <CheckCircle2 size={14} color="var(--green)" />
          ) : (
            <XCircle size={14} color="var(--red)" />
          )}{' '}
          Correct answer: <strong>{answer.correctAnswer}</strong>
        </div>
      ) : null}
      {answer.modelAnswer ? <div className="small muted">Marking guide: {answer.modelAnswer}</div> : null}
      <MarksAndComment answer={answer} released={released} marks={marks} setMarks={setMarks} />
    </div>
  )
}
