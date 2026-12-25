import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import type { PracticeQuestion } from '../../courses/api/practiceApi'
import { AnswerInput } from '../../courses/practice/AnswerInput'
import { hasAnswer } from '../../courses/practice/usePracticeAnswers'
import '../styles/paper.css'
import type { PaperAnswers } from './usePaperAnswers'

/** What QuestionRunner needs. */
type QuestionRunnerProps = { questions: PracticeQuestion[]; paper: PaperAnswers; onFinish: () => void }

/** One question at a time. "Next" opens only after an answer, so no question can be skipped. */
export function QuestionRunner({ questions, paper, onFinish }: QuestionRunnerProps) {
  const [index, setIndex] = useState(0)
  const question = questions[index]
  const last = index === questions.length - 1
  const answered = hasAnswer(paper.answers[question.id])
  return (
    <Card>
      <div className="quiz">
        <div className="row-between">
          <strong>
            Question {index + 1} of {questions.length}
          </strong>
          <span className="muted small">{paper.answered} answered</span>
        </div>
        <div className="paper-progress" aria-hidden>
          <span style={{ width: `${(100 * paper.answered) / questions.length}%` }} />
        </div>
        <div className="quiz-question">
          <h2>{question.text}</h2>
          <AnswerInput
            key={question.id}
            question={question}
            answer={paper.answers[question.id] ?? {}}
            onAnswer={(answer) => paper.setAnswer(question.id, answer)}
          />
        </div>
        {answered ? null : <p className="muted small">Answer this question to go on.</p>}
        <div className="row-between">
          <Button variant="secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            <ArrowLeft size={16} /> Back
          </Button>
          {last ? (
            <Button loading={paper.busy} disabled={!paper.ready} onClick={onFinish}>
              <Check size={16} /> Finish
            </Button>
          ) : (
            <Button disabled={!answered} onClick={() => setIndex(index + 1)}>
              Next <ArrowRight size={16} />
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
