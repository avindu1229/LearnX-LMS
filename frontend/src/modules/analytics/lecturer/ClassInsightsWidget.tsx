import { ChartColumn } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { useApi } from '../../../lib/useApi'
import { classApi } from '../api/classApi'

/** Lecturer dashboard card: each course's class average and its weakest topic. */
export function ClassInsightsWidget() {
  const state = useApi(classApi.lecturerOverview, [])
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
