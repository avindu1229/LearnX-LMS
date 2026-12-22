import { CheckCheck, Sparkles } from 'lucide-react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { StatCard } from '../../../components/StatCard'
import { celebrate, notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import type { Exam } from '../api/examsApi'
import { markingApi } from '../api/markingApi'
import { AttemptResultRow } from './AttemptResultRow'

/** Every attempt of this exam: mark it, check it and release the results. */
export function ResultsTab({ exam }: { exam: Exam }) {
  const results = useApi(() => markingApi.results(exam.id), [exam.id])
  const attempts = useApi(() => markingApi.attempts(exam.id), [exam.id])
  const act = async (fn: () => Promise<{ verified?: number; skipped?: number; released?: number }>) => {
    try {
      const r = await fn()
      if (r.released !== undefined) {
        notify.success(`${r.released} results released to students`)
        if (r.released) celebrate()
      } else notify.success(`${r.verified} verified${r.skipped ? `, ${r.skipped} still need marking` : ''}`)
      results.reload()
      attempts.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <div className="stack">
      <Loader state={results}>
        {(r) => (
          <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
            <StatCard label="Submitted" value={r.stats.submitted} />
            <StatCard label="Average" value={r.stats.average} suffix="%" tone="amber" />
            <StatCard label="Highest" value={r.stats.highest} suffix="%" tone="green" />
            <StatCard
              label="Pass rate"
              value={r.stats.passRate ?? '—'}
              suffix={r.stats.passRate == null ? '' : '%'}
              tone="sky"
            />
          </div>
        )}
      </Loader>
      <Card title="Students' attempts" actions={<ResultActions act={act} exam={exam} />}>
        <Loader state={attempts}>
          {(list) =>
            list.length === 0 ? (
              <p className="muted">Nobody has sat this exam yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Status</th>
                      <th>Score</th>
                      <th>To mark</th>
                      <th>Result</th>
                      <th>Integrity</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((a) => (
                      <AttemptResultRow key={a.attemptId} attempt={a} exam={exam} />
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </Loader>
      </Card>
    </div>
  )
}

/** Check and release the results. */
function ResultActions({
  act,
  exam,
}: {
  act: (fn: () => Promise<{ verified?: number; skipped?: number; released?: number }>) => Promise<void>
  exam: Exam
}) {
  return (
    <>
      <Button className="btn-sm" variant="secondary" onClick={() => act(() => markingApi.verify(exam.id))}>
        <CheckCheck size={14} /> Verify marked results
      </Button>
      <Button className="btn-sm" onClick={() => act(() => markingApi.release(exam.id))}>
        <Sparkles size={14} /> Release verified results
      </Button>
    </>
  )
}
