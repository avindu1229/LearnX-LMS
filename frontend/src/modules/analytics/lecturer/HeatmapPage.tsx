import { Grid3x3 } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { useCoursePick } from '../../assessment/shared/useCoursePick'
import { classApi } from '../api/classApi'
import { statusLabel } from '../shared/progressLabels'
import { toneOf } from '../shared/TopicBadges'

/** Lecturer: student × topic grid. Red cells show where to re-teach. */
export function HeatmapPage() {
  const { cid, picker } = useCoursePick()
  const state = useApi(() => (cid ? classApi.heatmap(cid) : Promise.resolve(null)), [cid])
  return (
    <>
      <PageHeader
        title="Topic heatmap"
        subtitle="Each cell is a student's score on a topic in released exams. Click a name for that student's profile."
      />
      <div className="stack">
        <Card>{picker}</Card>
        <Loader state={state}>
          {(h) =>
            !h ? null : h.students.length === 0 ? (
              <Card>
                <EmptyState title="No students yet" icon={Grid3x3} />
              </Card>
            ) : (
              <Card>
                <div className="row small" style={{ marginBottom: '0.75rem' }}>
                  {(['WEAK', 'NEEDS_IMPROVEMENT', 'GOOD', 'STRONG'] as const).map((s) => (
                    <span key={s} className={`badge ${toneOf(s)}`}>
                      {statusLabel[s]}
                    </span>
                  ))}
                  <span className="badge tone-none">No result</span>
                </div>
                <div className="table-wrap">
                  <table className="heat-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        {h.topics.map((t) => (
                          <th key={t.id}>{t.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {h.students.map((s) => (
                        <tr key={s.studentId}>
                          <td>
                            <Link to={`/lecturer/student-insights?course=${cid}&student=${s.studentId}`}>
                              {s.fullName}
                            </Link>
                            <div className="small muted">{s.studentNumber}</div>
                          </td>
                          {s.cells.map((c) => (
                            <td key={c.topicId} className={`cell ${toneOf(c.status)}`}>
                              {c.percentage == null ? '—' : `${Math.round(Number(c.percentage))}%`}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )
          }
        </Loader>
      </div>
    </>
  )
}
