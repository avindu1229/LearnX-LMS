import { ChartColumn, Target } from 'lucide-react'
import { Link } from 'react-router'
import { Card, EmptyState, Loader } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { analyticsApi } from './api'
import { PriorityBadge } from './parts'

/** Student dashboard card: the single most useful next step. */
export function StudyNowWidget() {
  const state = useApi(analyticsApi.nextAction, [])
  return (
    <Card
      title="What should I study now?"
      icon={Target}
      actions={
        <Link to="/student/study-plan" className="small">
          Study plan
        </Link>
      }
    >
      <Loader state={state}>
        {({ action }) =>
          action === null ? (
            <EmptyState title="You are on track">
              No weak topics right now. Try a practice set to stay sharp.
            </EmptyState>
          ) : (
            <div className="study-now">
              <PriorityBadge priority={action.priority} />
              <h3>
                {action.topicName}
                {action.percentage != null ? ` · ${action.percentage}%` : ''}
              </h3>
              <p>{action.reasons[0]}</p>
              <div className="row">
                {action.steps.slice(0, 3).map((s, i) => (
                  <Link
                    key={s.kind}
                    to={s.link}
                    className={`btn ${i === 0 ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                  >
                    {s.label}
                  </Link>
                ))}
              </div>
            </div>
          )
        }
      </Loader>
    </Card>
  )
}

/** Lecturer dashboard card: each course's class average and its weakest topic. */
export function ClassInsightsWidget() {
  const state = useApi(analyticsApi.lecturerOverview, [])
  return (
    <Card
      title="Class insights"
      icon={ChartColumn}
      actions={
        <Link to="/lecturer/insights" className="small">
          Open
        </Link>
      }
    >
      <Loader state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title="No courses yet" />
          ) : (
            <div className="stack-sm">
              {rows.map((c) => (
                <Link
                  key={c.courseId}
                  to={`/lecturer/student-insights?course=${c.courseId}`}
                  className="material"
                >
                  <div>
                    <strong>{c.title}</strong>
                    <div className="small muted">
                      {c.students} students
                      {c.weakestTopic
                        ? ` · weakest: ${c.weakestTopic.name} (${c.weakestTopic.classPercentage}%)`
                        : ''}
                    </div>
                  </div>
                  <div className="small" style={{ textAlign: 'right' }}>
                    {c.classAverage != null ? (
                      <strong>{c.classAverage}%</strong>
                    ) : (
                      <span className="muted">no results</span>
                    )}
                    {c.strugglingStudents ? (
                      <div style={{ color: 'var(--red)' }}>{c.strugglingStudents} struggling</div>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          )
        }
      </Loader>
    </Card>
  )
}
