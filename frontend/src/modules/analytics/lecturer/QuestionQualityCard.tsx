import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import type { ApiState } from '../../../lib/useApi'
import type { QuestionStat } from '../api/classApi'

/** Questions that are too easy or too hard. */
export function QuestionQualityCard({ questions }: { questions: ApiState<QuestionStat[]> }) {
  return (
    <Card title="Question quality">
      <Loader state={questions}>
        {(list) =>
          list.length === 0 ? (
            <p className="muted">No answered questions yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Question</th>
                    <th>Answers</th>
                    <th>Correct</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {list.slice(0, 12).map((q) => (
                    <QuestionRow key={q.questionId} question={q} />
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </Loader>
    </Card>
  )
}

/** One question: how many students got it right. */
function QuestionRow({ question }: { question: QuestionStat }) {
  return (
    <tr>
      <td>
        {question.text}
        <div className="small muted">
          {question.topicName} · {question.difficulty.toLowerCase()}
        </div>
      </td>
      <td>{question.attempts}</td>
      <td>{question.correctRate}%</td>
      <td>
        {question.flag ? (
          <Badge
            value={question.flag === 'TOO_HARD' ? 'REJECTED' : 'PENDING'}
            label={question.flag === 'TOO_HARD' ? 'Too hard?' : 'Too easy?'}
          />
        ) : null}
      </td>
    </tr>
  )
}
