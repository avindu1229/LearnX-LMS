import type { PracticeQuestion } from '../api/practiceApi'
import { hasAnswer, type PracticeAnswers } from './usePracticeAnswers'

/** One small bar for each question. Answered bars are filled. Click a bar to go there. */
export function QuestionSteps({
  questions,
  answers,
  index,
  onGo,
}: {
  questions: PracticeQuestion[]
  answers: PracticeAnswers
  index: number
  onGo: (index: number) => void
}) {
  return (
    <div className="quiz-steps">
      {questions.map((question, i) => (
        <button
          key={question.id}
          className={`${hasAnswer(answers[question.id]) ? 'filled' : ''} ${i === index ? 'now' : ''}`}
          aria-label={`Question ${i + 1}`}
          aria-current={i === index}
          onClick={() => onGo(i)}
        />
      ))}
    </div>
  )
}
