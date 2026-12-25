import { CircleHelp } from 'lucide-react'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import type { ApiState } from '../../../lib/useApi'
import type { QuestionStat } from '../api/classApi'
import '../styles/questions.css'

/** How many students got each question right, the hardest first. */
export function QuestionQualityCard({ questions }: { questions: ApiState<QuestionStat[]> }) {
  return (
    <Card title="Hardest questions" icon={CircleHelp}>
      <Loader state={questions}>
        {(list) =>
          list.length === 0 ? (
            <p className="muted">No answered questions yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="question-table">
                <thead>
                  <tr>
                    <th>Question</th>
                    <th>Topic</th>
                    <th>Level</th>
                    <th>Answers</th>
                    <th>Correct</th>
                  </tr>
                </thead>
                <tbody>
                  {list.slice(0, 10).map((q) => (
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

/** One question. The label warns about a question that may be too hard or too easy. */
function QuestionRow({ question }: { question: QuestionStat }) {
  const tooHard = question.flag === 'TOO_HARD'
  return (
    <tr>
      <td>{question.text}</td>
      <td>{question.topicName}</td>
      <td>
        <Badge value={question.difficulty} />
      </td>
      <td>{question.attempts}</td>
      <td>
        <div className="question-rate">
          <div className="bar">
            <div className="bar-fill bar-plain" style={{ width: `${question.correctRate}%` }} />
          </div>
          <span>{question.correctRate}%</span>
        </div>
        {question.flag ? (
          <Badge value={tooHard ? 'REJECTED' : 'PENDING'} label={tooHard ? 'Too hard?' : 'Too easy?'} />
        ) : null}
      </td>
    </tr>
  )
}
