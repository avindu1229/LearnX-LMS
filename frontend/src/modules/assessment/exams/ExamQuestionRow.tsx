import { Badge } from '../../../components/Badge'
import type { ExamQuestion } from '../api/examsApi'
import { typeLabel } from '../api/questionsApi'
import { QuestionRowButtons } from './QuestionRowButtons'

/** What ExamQuestionRow needs. */
type ExamQuestionRowProps = {
  question: ExamQuestion
  draft: boolean
  save: (list: { questionId: number; marks?: number }[]) => Promise<void>
  current: { questionId: number; marks: number }[]
  index: number
  move: (i: number, d: number) => void
  questions: ExamQuestion[]
}

/** One question of the exam. */
export function ExamQuestionRow({
  question,
  draft,
  save,
  current,
  index,
  move,
  questions,
}: ExamQuestionRowProps) {
  return (
    <tr>
      <td>{question.orderNo}</td>
      <td>
        {question.text}
        <div className="small muted">{question.topicName}</div>
      </td>
      <td>{typeLabel(question.type)}</td>
      <td>
        <Badge value={question.difficulty} />
      </td>
      <td>{draft ? <MarksInput question={question} save={save} current={current} /> : question.marks}</td>
      {draft ? (
        <QuestionRowButtons
          index={index}
          move={move}
          questions={questions}
          save={save}
          current={current}
          question={question}
        />
      ) : null}
    </tr>
  )
}

/** The marks of one question. It saves when you leave the box. */
function MarksInput({
  question,
  save,
  current,
}: {
  question: ExamQuestion
  save: (list: { questionId: number; marks?: number }[]) => Promise<void>
  current: { questionId: number; marks: number }[]
}) {
  return (
    <input
      className="input"
      style={{ width: 70 }}
      type="number"
      min={0.5}
      max={100}
      step={0.5}
      defaultValue={question.marks}
      onBlur={(e) =>
        Number(e.target.value) !== question.marks &&
        save(
          current.map((c) =>
            c.questionId === question.questionId ? { ...c, marks: Number(e.target.value) } : c,
          ),
        )
      }
    />
  )
}
