import type { Dispatch, SetStateAction } from 'react'
import type { MarkingAnswer } from '../api/markingTypes'
import { isObjective } from '../api/questionsApi'
import type { MarkInput } from './useMarks'

/** What MarksAndComment needs. */
type MarksAndCommentProps = {
  answer: MarkingAnswer
  released: boolean
  marks: Record<number, MarkInput>
  setMarks: Dispatch<SetStateAction<Record<number, MarkInput>>>
}

/** Type the marks and a comment for one answer. */
export function MarksAndComment({ answer, released, marks, setMarks }: MarksAndCommentProps) {
  return (
    <div className="row">
      <label className="row small">
        Marks
        <input
          className="input"
          style={{ width: 80 }}
          type="number"
          min={0}
          max={answer.maxMarks}
          step={0.5}
          disabled={released}
          value={marks[answer.questionId].marks}
          onChange={(e) =>
            setMarks({
              ...marks,
              [answer.questionId]: {
                ...marks[answer.questionId],
                marks: e.target.value === '' ? '' : Number(e.target.value),
              },
            })
          }
        />{' '}
        / {answer.maxMarks}
      </label>
      {!isObjective(answer.type) ? (
        <input
          className="input"
          style={{ flex: 1 }}
          placeholder="Feedback for the student (optional)"
          maxLength={2000}
          disabled={released}
          value={marks[answer.questionId].feedback}
          onChange={(e) =>
            setMarks({
              ...marks,
              [answer.questionId]: { ...marks[answer.questionId], feedback: e.target.value },
            })
          }
        />
      ) : null}
    </div>
  )
}
