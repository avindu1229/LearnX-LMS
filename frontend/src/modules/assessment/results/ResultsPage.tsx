import { Award } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { formatDateTime } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { resultsApi } from '../api/resultsApi'

/** Student: released results only. */
export function ResultsPage() {
  const state = useApi(resultsApi.myResults, [])
  return (
    <>
      <PageHeader
        title="Results & feedback"
        subtitle="Results appear here once your lecturer has marked and released them."
      />
      <Loader state={state}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState title="No results yet" icon={Award}>
                After you sit an exam and the lecturer releases it, your marks and feedback appear here.
              </EmptyState>
            </Card>
          ) : (
            <Card>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Exam</th>
                      <th>Course</th>
                      <th>Score</th>
                      <th>%</th>
                      <th>Released</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.examTitle}</strong>
                        </td>
                        <td>{r.courseTitle}</td>
                        <td>
                          {r.score} / {r.totalMarks}
                        </td>
                        <td>
                          {r.percentage}%{' '}
                          {r.passed === true ? (
                            <Badge value="APPROVED" label="Pass" />
                          ) : r.passed === false ? (
                            <Badge value="REJECTED" label="Not yet" />
                          ) : null}
                        </td>
                        <td className="small">{formatDateTime(r.releasedAt)}</td>
                        <td>
                          <Link className="btn btn-secondary btn-sm" to={`/student/results/${r.id}`}>
                            Feedback
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )
        }
      </Loader>
    </>
  )
}
