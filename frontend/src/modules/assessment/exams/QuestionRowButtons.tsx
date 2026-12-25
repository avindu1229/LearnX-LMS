import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { Button } from '../../../components/Button'
import type { ExamQuestion } from '../api/examsApi'

/** What QuestionRowButtons needs. */
type QuestionRowButtonsProps = {
  index: number
  move: (i: number, d: number) => void
  questions: ExamQuestion[]
  save: (list: { questionId: number; marks?: number }[]) => Promise<void>
  current: { questionId: number; marks: number }[]
  question: ExamQuestion
}

/** Move a question up or down, or take it out of the exam. */
export function QuestionRowButtons({
  index,
  move,
  questions,
  save,
  current,
  question,
}: QuestionRowButtonsProps) {
  return (
    <td className="row">
      <Button
        className="btn-sm"
        variant="ghost"
        disabled={index === 0}
        aria-label="Move up"
        onClick={() => move(index, -1)}
      >
        <ArrowUp size={14} />
      </Button>
      <Button
        className="btn-sm"
        variant="ghost"
        disabled={index === questions.length - 1}
        aria-label="Move down"
        onClick={() => move(index, 1)}
      >
        <ArrowDown size={14} />
      </Button>
      <Button
        className="btn-sm"
        variant="ghost"
        aria-label="Remove"
        onClick={() => save(current.filter((c) => c.questionId !== question.questionId))}
      >
        <Trash2 size={14} />
      </Button>
    </td>
  )
}
