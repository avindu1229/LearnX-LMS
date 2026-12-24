import { BookOpen, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Pagination } from '../../../components/Pagination'
import { formatDate, plural } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'

/** The students in this course. Only the lecturer gets the link to a student's insight page. */
export function StudentsTab({ courseId, showInsight }: { courseId: number; showInsight: boolean }) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const state = useApi(() => courseAdminApi.students(courseId, { search, page }), [courseId, search, page])
  return (
    <Card title="Students in this course" icon={Users}>
      <div className="toolbar">
        <TextField
          label="Search"
          name="search"
          placeholder="Name or student number"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
      </div>
      <Loader state={state}>
        {(p) =>
          p.items.length === 0 ? (
            <EmptyState title="No students yet" icon={BookOpen}>
              Students appear here when their payment is approved.
            </EmptyState>
          ) : (
            <>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Number</th>
                      <th>Status</th>
                      <th>Can open</th>
                      <th>Joined by</th>
                      <th>Since</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {p.items.map((s) => (
                      <tr key={s.studentId}>
                        <td>
                          <strong>{s.fullName}</strong>
                        </td>
                        <td className="mono">{s.studentNumber}</td>
                        <td>
                          <Badge value={s.status} />
                        </td>
                        <td>{s.fullAccess ? 'Whole course' : plural(s.monthCount, 'month')}</td>
                        <td>
                          {s.source === 'PAYMENT' ? 'Payment' : s.source === 'ADMIN' ? 'Admin' : 'Demo data'}
                        </td>
                        <td>{formatDate(s.enrolledAt)}</td>
                        <td>
                          {showInsight ? (
                            <Link to={`/lecturer/student-insights?course=${courseId}&student=${s.studentId}`}>
                              Insight
                            </Link>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={p.page} pageSize={p.pageSize} total={p.total} onPage={setPage} />
            </>
          )
        }
      </Loader>
    </Card>
  )
}
