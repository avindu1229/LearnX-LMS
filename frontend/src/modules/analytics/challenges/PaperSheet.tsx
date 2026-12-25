import { Check } from 'lucide-react'
import { Button } from '../../../components/Button'
import type { PracticeQuestion } from '../../courses/api/practiceApi'
import { AnswerInput } from '../../courses/practice/AnswerInput'
import type { PaperAnswers } from '../questionBank/usePaperAnswers'
import '../styles/paper.css'

/** What PaperSheet needs. */
type PaperSheetProps = { title: string; questions: PracticeQuestion[]; paper: PaperAnswers }

/** The whole paper on one page. It can be handed in only when every question has an answer. */
export function PaperSheet({ title, questions, paper }: PaperSheetProps) {
  const left = questions.length - paper.answered
  return (
    <section className="card paper-sheet">
      <header>
        <h2>{title}</h2>
        <span className="muted">{questions.length} questions. Answer all of them.</span>
      </header>
      <ol>
        {questions.map((question) => (
          <li key={question.id}>
            <strong>{question.text}</strong>
            <AnswerInput
              question={question}
              answer={paper.answers[question.id] ?? {}}
              onAnswer={(answer) => paper.setAnswer(question.id, answer)}
            />
          </li>
        ))}
      </ol>
      <div className="row-between">
        <span className="muted">{left ? `${left} still without an answer` : 'All questions are answered'}</span>
        <Button loading={paper.busy} disabled={!paper.ready} onClick={() => void paper.check()}>
          <Check size={16} /> Hand in
        </Button>
      </div>
    </section>
  )
}
