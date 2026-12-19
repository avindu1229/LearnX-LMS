import { useState } from 'react'
import { useCurrentUser } from '../../app/AuthContext'
import { Alert, Badge, Button, Card, EmptyState, Loader, PageHeader, SelectField, TextField } from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { adminRegistrationApi, paymentsApi, type PaymentSubmission } from './api'

function formatLkr(amount: number) {
  return `LKR ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function PaymentVerificationPage() {
  const user = useCurrentUser()
  const isAdmin = user.role === 'admin'

  const [statusFilter, setStatusFilter] = useState('PENDING')
  const [notesById, setNotesById] = useState<Record<number, string>>({})
  const [reasonById, setReasonById] = useState<Record<number, string>>({})
  const [busyId, setBusyId] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const paymentsState = useApi(() => paymentsApi.list(statusFilter), [statusFilter])
  const coursesState = useApi(() => (isAdmin ? adminRegistrationApi.courses() : Promise.resolve([])), [isAdmin])
  const enrollmentsState = useApi(() => (isAdmin ? adminRegistrationApi.enrollments() : Promise.resolve([])), [isAdmin])

  const handleApprove = async (p: PaymentSubmission) => {
    setBusyId(p.id)
    setError(null)
    setMessage(null)
    try {
      await paymentsApi.approve(p.id, notesById[p.id])
      setMessage(`Payment #${p.id} approved and student enrolment activated.`)
      paymentsState.reload()
      if (isAdmin) {
        coursesState.reload()
        enrollmentsState.reload()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve payment.')
    } finally {
      setBusyId(null)
    }
  }

  const handleReject = async (p: PaymentSubmission) => {
    const reason = (reasonById[p.id] ?? '').trim()
    if (reason.length < 3) {
      setError('Please enter a rejection reason (at least 3 characters).')
      return
    }
    setBusyId(p.id)
    setError(null)
    setMessage(null)
    try {
      await paymentsApi.reject(p.id, reason, notesById[p.id])
      setMessage(`Payment #${p.id} rejected and student notified.`)
      paymentsState.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject payment.')
    } finally {
      setBusyId(null)
    }
  }

  const handleCourseStatus = async (courseId: number, status: string) => {
    setError(null)
    setMessage(null)
    try {
      await adminRegistrationApi.updateCourseStatus(courseId, status)
      setMessage(`Course status updated to ${status}.`)
      coursesState.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update course status.')
    }
  }

  const handleEnrollmentStatus = async (enrollmentId: number, status: string) => {
    setError(null)
    setMessage(null)
    try {
      await adminRegistrationApi.updateEnrollmentStatus(enrollmentId, status)
      setMessage(`Registration status updated to ${status}.`)
      enrollmentsState.reload()
      coursesState.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update registration status.')
    }
  }

  return (
    <>
      <PageHeader
        title="Payment Verification & Course Control"
        subtitle={
          isAdmin
            ? 'Review bank slips, approve or reject payments, manage registration status, and control course activation.'
            : 'Review and verify payment submissions for courses you teach.'
        }
      />

      {error ? <Alert kind="error">{error}</Alert> : null}
      {message ? <Alert kind="success">{message}</Alert> : null}

      <Card
        title="Payment submissions"
        actions={
          <SelectField label="" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="">All</option>
          </SelectField>
        }
      >
        <Loader state={paymentsState}>
          {(items) =>
            items.length === 0 ? (
              <EmptyState title="No payment submissions match this filter" />
            ) : (
              <div className="stack">
                {items.map((p) => (
                  <div key={p.id} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                      <div>
                        <strong>Payment #{p.id}</strong> · {p.studentName} ({p.studentEmail}) · <strong>{formatLkr(p.totalAmountLkr)}</strong>
                        <div className="muted" style={{ fontSize: '0.88rem' }}>
                          Submitted {formatDateTime(p.createdAt)} · Slip:{' '}
                          <a href={paymentsApi.slipUrl(p.id)} target="_blank" rel="noreferrer">{p.slipFileName}</a>
                          {p.paymentReference ? ` · Ref: ${p.paymentReference}` : ''}
                        </div>
                      </div>
                      <Badge value={p.status} />
                    </div>

                    <p className="muted" style={{ marginTop: '0.5rem' }}>
                      Courses: {p.courses.map((c) => `${c.courseCode} (${c.title})`).join(', ')}
                    </p>

                    {p.status === 'PENDING' ? (
                      <div className="form" style={{ marginTop: '0.75rem' }}>
                        <div className="form-row">
                          <TextField
                            label="Verification details / notes (optional)"
                            value={notesById[p.id] ?? ''}
                            onChange={(e) => setNotesById((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            placeholder="e.g. Verified bank ref #8821"
                          />
                          <TextField
                            label="Rejection reason (required if rejecting)"
                            value={reasonById[p.id] ?? ''}
                            onChange={(e) => setReasonById((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            placeholder="e.g. Slip amount does not match or image unreadable"
                          />
                        </div>
                        <div className="form-actions">
                          <Button variant="danger" loading={busyId === p.id} onClick={() => handleReject(p)}>
                            Reject payment
                          </Button>
                          <Button variant="primary" loading={busyId === p.id} onClick={() => handleApprove(p)}>
                            Approve &amp; activate
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
                        {p.reviewedByName ? (
                          <p className="muted">Reviewed by {p.reviewedByName}{p.reviewedAt ? ` on ${formatDateTime(p.reviewedAt)}` : ''}</p>
                        ) : null}
                        {p.verificationNotes ? <p><strong>Verification details:</strong> {p.verificationNotes}</p> : null}
                        {p.rejectionReason ? <p><strong>Rejection reason:</strong> {p.rejectionReason}</p> : null}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          }
        </Loader>
      </Card>

      {isAdmin ? (
        <>
          <Card title="Course activation control">
            <Loader state={coursesState}>
              {(courses) =>
                courses.length === 0 ? (
                  <EmptyState title="No courses found" />
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Title</th>
                          <th>Subject</th>
                          <th>Lecturer</th>
                          <th>Price</th>
                          <th>Active students</th>
                          <th>Status</th>
                          <th>Control</th>
                        </tr>
                      </thead>
                      <tbody>
                        {courses.map((c) => (
                          <tr key={c.id}>
                            <td><strong>{c.courseCode}</strong></td>
                            <td>{c.title}</td>
                            <td>{c.subjectName}</td>
                            <td>{c.lecturerName}</td>
                            <td>{formatLkr(c.priceLkr)}</td>
                            <td>{c.activeEnrollments}</td>
                            <td><Badge value={c.status} /></td>
                            <td>
                              <select
                                aria-label={`Status for ${c.courseCode}`}
                                value={c.status}
                                onChange={(e) => handleCourseStatus(c.id, e.target.value)}
                                style={{ padding: '0.35rem 0.5rem', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}
                              >
                                <option value="PUBLISHED">PUBLISHED</option>
                                <option value="DRAFT">DRAFT</option>
                                <option value="ARCHIVED">ARCHIVED</option>
                              </select>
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

          <Card title="Student registration status">
            <Loader state={enrollmentsState}>
              {(enrollments) =>
                enrollments.length === 0 ? (
                  <EmptyState title="No student registrations yet" />
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Course</th>
                          <th>Registered</th>
                          <th>Status</th>
                          <th>Update status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {enrollments.map((en) => (
                          <tr key={en.id}>
                            <td>
                              <strong>{en.studentName}</strong>
                              <div className="muted" style={{ fontSize: '0.85rem' }}>{en.studentEmail}</div>
                            </td>
                            <td><strong>{en.courseCode}</strong> — {en.courseTitle}</td>
                            <td className="muted">{formatDateTime(en.enrolledAt)}</td>
                            <td><Badge value={en.status} /></td>
                            <td>
                              <select
                                aria-label={`Registration status for ${en.studentName} ${en.courseCode}`}
                                value={en.status}
                                onChange={(e) => handleEnrollmentStatus(en.id, e.target.value)}
                                style={{ padding: '0.35rem 0.5rem', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}
                              >
                                <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                                <option value="ACTIVE">ACTIVE</option>
                                <option value="CANCELLED">CANCELLED</option>
                              </select>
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
      ) : null}
    </>
  )
}
