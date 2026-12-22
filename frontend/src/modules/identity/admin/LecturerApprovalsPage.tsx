import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'
import { Loader } from '../../../components/Loader'
import { PageHeader } from '../../../components/PageHeader'
import { formatDate } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { usersApi } from '../api/usersApi'

/** Lecturers who registered themselves (only when self-registration is turned on). */
export function LecturerApprovalsPage() {
  const state = useApi(usersApi.pendingLecturers, [])
  return (
    <>
      <PageHeader
        title="Lecturer approvals"
        subtitle="Review lecturer applications. Open an application to approve or reject it."
      />
      <Card>
        <Loader state={state}>
          {(items) =>
            items.length === 0 ? (
              <EmptyState title="No pending applications">
                Lecturer accounts you create yourself are active straight away.
              </EmptyState>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Lecturer ID</th>
                      <th>Department</th>
                      <th>Applied</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((l) => (
                      <tr key={l.id}>
                        <td>
                          <strong>{l.fullName}</strong>
                        </td>
                        <td>{l.email}</td>
                        <td>{l.lecturerNumber}</td>
                        <td>{l.department}</td>
                        <td className="muted">{formatDate(l.createdAt)}</td>
                        <td>
                          <Link to={`/admin/users/${l.id}`}>Review</Link>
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
    </>
  )
}
