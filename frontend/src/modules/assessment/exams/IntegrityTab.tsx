import { ShieldAlert } from 'lucide-react'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { markingApi } from '../api/markingApi'

/** Warning signs for each attempt. They are hints, not proof. */
export function IntegrityTab({ examId }: { examId: number }) {
  const state = useApi(() => markingApi.integrity(examId), [examId])
  return (
    <Card title="Exam integrity" icon={ShieldAlert}>
      <p className="muted small">
        Signals from the exam page: leaving the window, changing answers many times, answering very fast.
        "Review recommended" means a human should look; it never means the student cheated.
      </p>
      <Loader state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <p className="muted">No attempts yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Left window</th>
                    <th>Answer changes</th>
                    <th>Very fast answers</th>
                    <th>Long pauses</th>
                    <th>Level</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.attemptId}>
                      <td>{r.student.fullName}</td>
                      <td>{r.focusLosses}</td>
                      <td>{r.answerChanges}</td>
                      <td>{r.fastAnswers}</td>
                      <td>{r.longPauses}</td>
                      <td>
                        <Badge
                          value={r.level}
                          label={r.level === 'NORMAL' ? 'Normal' : 'Review recommended'}
                        />
                        {r.reasons.length ? <div className="small muted">{r.reasons.join('; ')}</div> : null}
                      </td>
                    </tr>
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
