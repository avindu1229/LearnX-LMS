import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import type { PracticeSet } from '../api/practiceApi'
import { PracticeQuestionCard } from './PracticeQuestionCard'
import { usePracticeAnswers } from './usePracticeAnswers'

/** One practice set: answer the questions, then check them. */
export function PracticeRunner({ set, onDone }: { set: PracticeSet; onDone: () => void }) {
  const { answers, setAnswers, result, busy, check, res } = usePracticeAnswers(set, onDone)
  return (
    <Card
      title={`${set.topicName} · ${set.questions.length} questions`}
      actions={
        result ? (
          <span className="badge badge-green">
            Score {result.score} / {result.total}
          </span>
        ) : null
      }
    >
      <div className="stack">
        {set.questions.map((q, i) => {
          const r = res(q.id)
          const a = answers[q.id] ?? {}
          return (
            <PracticeQuestionCard
              key={q.id}
              question={q}
              r={r}
              i={i}
              a={a}
              result={result}
              setAnswers={setAnswers}
              answers={answers}
            />
          )
        })}
        {!result ? (
          <div className="form-actions">
            <Button loading={busy} onClick={check}>
              Check my answers
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  )
}
