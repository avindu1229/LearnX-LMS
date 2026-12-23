import { CalendarClock } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { useApi } from '../../../lib/useApi'
import { takeExamApi } from '../api/takeExamApi'
import { relTime } from '../shared/examTime'

/** Dashboard widget (student): the next exams. */
export function UpcomingExamsWidget() {
  const state = useApi(() => takeExamApi.studentExams(), [])
  const list = (state.data ?? [])
    .filter((e) => e.status === 'SCHEDULED' && e.phase !== 'CLOSED' && (e.phase === 'UPCOMING' || e.canStart))
    .slice(0, 4)
  return (
    <Card
      title="Upcoming exams"
      icon={CalendarClock}
      actions={
        <Link to="/student/exams" className="small">
          All exams
        </Link>
      }
    >
      {state.loading && !state.data ? (
        <p className="muted">Loading…</p>
      ) : list.length === 0 ? (
        <p className="muted">No exams coming up.</p>
      ) : (
        <div className="stack-sm">
          {list.map((e) => (
            <Link
              key={e.id}
              to={e.phase === 'OPEN' ? `/student/exams/${e.id}/take` : '/student/exams'}
              className="material"
            >
              <div>
                <strong>{e.title}</strong>
                <div className="small muted">
                  {e.courseTitle} · {e.durationMinutes} min
                </div>
              </div>
              {e.phase === 'OPEN' ? (
                <Badge value="OPEN" label="Open now" />
              ) : (
                <span className="small muted">{relTime(e.startsAt)}</span>
              )}
            </Link>
          ))}
        </div>
      )}
    </Card>
  )
}
