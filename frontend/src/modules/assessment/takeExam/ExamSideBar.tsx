import { Send, Timer } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import type { AttemptQuestion } from '../api/takeExamApi'

/** What ExamSideBar needs. */
type ExamSideBarProps = {
  timeLeft: number
  minutes: number
  seconds: number
  questions: AttemptQuestion[]
  answered: (x: AttemptQuestion) => boolean
  index: number
  setIndex: Dispatch<SetStateAction<number>>
  unanswered: number
  setConfirming: Dispatch<SetStateAction<boolean>>
}

/** The time left, and a button for every question. */
export function ExamSideBar({
  timeLeft,
  minutes,
  seconds,
  questions,
  answered,
  index,
  setIndex,
  unanswered,
  setConfirming,
}: ExamSideBarProps) {
  return (
    <div className="stack">
      <Card title="Time left" icon={Timer}>
        <div className={`exam-timer${timeLeft < 60000 ? ' low' : ''}`} role="timer" aria-live="off">
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </div>
      </Card>
      <Card title="Questions">
        <div className="navigator">
          {questions.map((x, i) => (
            <button
              key={x.questionId}
              type="button"
              aria-label={`Question ${i + 1}`}
              className={`${answered(x) ? 'answered' : ''} ${x.flagged ? 'flagged' : ''} ${i === index ? 'current' : ''}`}
              onClick={() => setIndex(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <p className="small muted mt">
          {questions.length - unanswered} answered · {questions.filter((x) => x.flagged).length} flagged
        </p>
        <Button className="mt" onClick={() => setConfirming(true)}>
          <Send size={16} /> Submit exam
        </Button>
      </Card>
    </div>
  )
}
