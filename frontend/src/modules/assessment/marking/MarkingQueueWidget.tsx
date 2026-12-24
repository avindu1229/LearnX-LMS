import { PenLine } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { useApi } from '../../../lib/useApi'
import { markingApi } from '../api/markingApi'

/** Dashboard widget (lecturer): exams with answers to mark or results to release. */
export function MarkingQueueWidget() {
  const state = useApi(markingApi.markingQueue, [])
  return (
    <Card
      title="Marking queue"
      icon={PenLine}
      actions={
        <Link to="/lecturer/marking" className="small">
          Open marking
        </Link>
      }
    >
      {state.loading && !state.data ? (
        <p className="muted">Loading…</p>
      ) : !state.data?.length ? (
        <p className="muted">All caught up. Nothing to mark.</p>
      ) : (
        <div className="stack-sm">
          {state.data.map((q) => (
            <Link key={q.examId} to={`/lecturer/exams/${q.examId}`} className="material">
              <div>
                <strong>{q.title}</strong>
                <div className="small muted">
                  {q.courseTitle} · {q.submitted} submitted
                </div>
              </div>
              {q.toMark > 0 ? (
                <Badge value="PENDING" label={`${q.toMark} to mark`} />
              ) : (
                <Badge value="VERIFIED" label={`${q.unreleased} to release`} />
              )}
            </Link>
          ))}
        </div>
      )}
    </Card>
  )
}
