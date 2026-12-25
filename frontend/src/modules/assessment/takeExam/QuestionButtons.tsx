import { Flag, Send } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { typeLabel } from '../api/questionsApi'
import type { AttemptQuestion } from '../api/takeExamApi'
import type { Save } from './useSaveAnswer'

/** The question number, the marks, and a button to flag it for later. */
export function QuestionTop({
  index,
  question,
  flag,
}: {
  index: number
  question: AttemptQuestion
  flag: () => void
}) {
  return (
    <div className="row-between">
      <span>
        <span className="q-num">Q{index + 1}.</span>{' '}
        <span className="small muted">
          {typeLabel(question.type)} · {question.marks} marks
        </span>
      </span>
      <Button className="btn-sm" variant={question.flagged ? 'secondary' : 'ghost'} onClick={flag}>
        <Flag size={14} /> {question.flagged ? 'Flagged' : 'Flag for review'}
      </Button>
    </div>
  )
}

/** What QuestionButtons needs. */
type QuestionButtonsProps = {
  index: number
  setIndex: Dispatch<SetStateAction<number>>
  save: Save
  questions: AttemptQuestion[]
  setConfirming: Dispatch<SetStateAction<boolean>>
}

/** Previous and Next, and if the answer is saved. */
export function QuestionButtons({ index, setIndex, save, questions, setConfirming }: QuestionButtonsProps) {
  return (
    <div className="row-between">
      <Button variant="secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>
        Previous
      </Button>
      <span className="save-state">
        {save === 'saving'
          ? 'Saving…'
          : save === 'saved'
            ? 'All answers saved'
            : save === 'error'
              ? 'Not saved, check your connection'
              : ''}
      </span>
      {index < questions.length - 1 ? (
        <Button onClick={() => setIndex(index + 1)}>Next</Button>
      ) : (
        <Button onClick={() => setConfirming(true)}>
          <Send size={16} /> Finish
        </Button>
      )}
    </div>
  )
}
