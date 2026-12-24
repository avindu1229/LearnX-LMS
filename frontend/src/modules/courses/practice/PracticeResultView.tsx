import { RotateCcw } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { ProgressRing } from '../../../components/charts/ProgressRing'
import { percent } from '../api/learningPathApi'
import type { PracticeResult, PracticeSet } from '../api/practiceApi'
import { AnswerReview } from './AnswerReview'
import { starScore } from './practiceOptions'
import type { PracticeAnswers } from './usePracticeAnswers'

/** A kind message that fits the score. */
function scoreMessage(score: number) {
  if (score >= starScore) return { title: 'Excellent work!', text: 'You have the third star for this topic.' }
  if (score >= 50)
    return { title: 'Good, you are close!', text: `Score ${starScore}% to win the third star.` }
  return {
    title: 'Keep going!',
    text: 'Read the answers below, look at the notes again, then try once more.',
  }
}

/** After the check: the score, what to do next, and every question with its answer. */
export function PracticeResultView({
  set,
  answers,
  result,
  onClose,
}: {
  set: PracticeSet
  answers: PracticeAnswers
  result: PracticeResult
  onClose: () => void
}) {
  // Short answers have no score. The student compares them with the model answer.
  const marked = set.questionType !== 'SHORT_ANSWER'
  const score = percent(result.score, result.total)
  const message = marked
    ? scoreMessage(score)
    : { title: 'Well done!', text: 'Now compare your answers with the model answers.' }
  return (
    <>
      <section className="card quiz-result">
        {marked ? (
          <ProgressRing
            value={score}
            size={150}
            label={`${result.score} of ${result.total}`}
            color={score >= starScore ? 'var(--accent)' : 'var(--brand)'}
          />
        ) : null}
        <div>
          <span className="muted small">{set.topicName}</span>
          <h1>{message.title}</h1>
          <p className="muted">{message.text}</p>
          <div className="row">
            <Button variant="ai" onClick={onClose}>
              <RotateCcw size={16} /> Practise again
            </Button>
            <Link className="btn btn-secondary" to={`/courses/${set.courseId}`}>
              Back to my learning path
            </Link>
          </div>
        </div>
      </section>
      {set.questions.map((question, i) => (
        <AnswerReview
          key={question.id}
          number={i + 1}
          question={question}
          answer={answers[question.id]}
          result={result.results.find((r) => r.questionId === question.id)}
        />
      ))}
    </>
  )
}
