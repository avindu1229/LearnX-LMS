import { CheckCircle2, CircleDot, XCircle } from 'lucide-react'
import type { PracticeQuestion, PracticeQuestionResult } from '../api/practiceApi'
import { hasAnswer, type PracticeAnswer } from './usePracticeAnswers'

/** How a right, a wrong and a not marked answer look. */
const looks = {
  right: { style: 'correct', icon: <CheckCircle2 size={20} color="var(--green)" /> },
  wrong: { style: 'wrong', icon: <XCircle size={20} color="var(--red)" /> },
  open: { style: '', icon: <CircleDot size={20} color="var(--brand)" /> },
}

/** The words of an answer. A multiple choice answer is saved as the id of the option. */
function answerText(question: PracticeQuestion, value: string) {
  if (question.type === 'MCQ') return question.options?.find((o) => String(o.id) === value)?.text ?? value
  if (question.type === 'TRUE_FALSE') return value === 'TRUE' ? 'True' : 'False'
  return value
}

/** One question after the check: my answer, the correct answer and why. */
export function AnswerReview({
  number,
  question,
  answer,
  result,
}: {
  number: number
  question: PracticeQuestion
  answer?: PracticeAnswer
  result?: PracticeQuestionResult
}) {
  const look = result?.isCorrect == null ? looks.open : result.isCorrect ? looks.right : looks.wrong
  const mine = String(answer?.optionId ?? answer?.text ?? '')
  return (
    <article className={`question ${look.style}`}>
      <div className="answer-review-head">
        {look.icon}
        <strong>
          {number}. {question.text}
        </strong>
      </div>
      <p>
        <span className="muted">Your answer: </span>
        {hasAnswer(answer) ? answerText(question, mine) : 'No answer'}
      </p>
      {result && result.isCorrect !== true ? (
        <p>
          <span className="muted">{result.isCorrect === null ? 'Model answer: ' : 'Correct answer: '}</span>
          <strong>{answerText(question, result.correctAnswer)}</strong>
        </p>
      ) : null}
      {result?.explanation ? <p className="answer-why">{result.explanation}</p> : null}
    </article>
  )
}
