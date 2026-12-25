import { RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import type { PracticeQuestion, PracticeResult } from '../../courses/api/practiceApi'
import { AnswerReview } from '../../courses/practice/AnswerReview'
import { ScoreRing } from '../shared/ScoreRing'
import type { PaperAnswers } from './usePaperAnswers'

/** What PaperResult needs. `children` are more buttons. */
type PaperResultProps = {
  questions: PracticeQuestion[]
  paper: PaperAnswers
  result: PracticeResult
  children?: ReactNode
}

/** After the check: the score, the next buttons and every question with its right answer. */
export function PaperResult({ questions, paper, result, children }: PaperResultProps) {
  const percent = Math.round((100 * result.score) / result.total)
  return (
    <>
      <Card>
        <div className="profile-top">
          <ScoreRing value={percent} label="correct" size={120} />
          <div className="profile-text">
            <h2>
              {result.score} of {result.total} correct
            </h2>
            <span className="muted">
              {percent === 100 ? 'Everything is right.' : 'Read the right answers below, then try again.'}
            </span>
            <div className="row">
              {children}
              <Button variant="secondary" onClick={paper.again}>
                <RotateCcw size={16} /> Try again
              </Button>
            </div>
          </div>
        </div>
      </Card>
      {questions.map((question, i) => (
        <AnswerReview
          key={question.id}
          number={i + 1}
          question={question}
          answer={paper.answers[question.id]}
          result={result.results.find((r) => r.questionId === question.id)}
        />
      ))}
    </>
  )
}
