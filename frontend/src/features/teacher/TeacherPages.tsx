import { useState } from 'react'
import { Async, DataTable, GlassCard, Notice, PageHeader, StatusBadge, money, shortDate, when } from '../../shared/components/ui.tsx'
import { useAsync } from '../../shared/useAsync.ts'
import { teacherApi } from './teacherApi.ts'

export function MyCoursesPage() {
  const courses = useAsync(teacherApi.courses)
  return (
    <>
      <PageHeader title="My courses" subtitle="Courses assigned to you." />
      <GlassCard>
        <Async state={courses}>
          {(rows) => (
            <DataTable
              rows={rows}
              empty="No courses are assigned to you yet."
              columns={[
                { header: 'Course', cell: (c) => <><strong>{c.title}</strong><br /><small className="muted">{c.subject} • {c.level}</small></> },
                { header: 'Price', cell: (c) => money(c.price) },
                { header: 'Status', cell: (c) => <StatusBadge status={c.status} /> },
                { header: 'Students', cell: (c) => c.students },
                { header: 'Pending requests', cell: (c) => c.pendingRequests },
              ]}
            />
          )}
        </Async>
      </GlassCard>
    </>
  )
}

export function MyStudentsPage() {
  const students = useAsync(teacherApi.students)
  return (
    <>
      <PageHeader title="My students" subtitle="Students approved to join your courses." />
      <GlassCard>
        <Async state={students}>
          {(rows) => (
            <DataTable
              rows={rows}
              empty="No students have been approved for your courses yet."
              columns={[
                { header: 'Name', cell: (s) => s.fullName },
                { header: 'Email', cell: (s) => s.email },
                { header: 'Courses', cell: (s) => s.courses },
                { header: 'Since', cell: (s) => shortDate(s.enrolledSince) },
              ]}
            />
          )}
        </Async>
      </GlassCard>
    </>
  )
}

export function EnrolmentRequestsPage() {
  const requests = useAsync(teacherApi.requests)
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState('')

  async function decide(id: number, decision: 'approve' | 'reject') {
    setBusy(id)
    setError('')
    try {
      await teacherApi.decide(id, decision)
      requests.reload()
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(null)
  }

  return (
    <>
      <PageHeader title="Enrolment requests" subtitle="Students waiting to join your courses." />
      <GlassCard>
        {error && <Notice kind="error">{error}</Notice>}
        <Async state={requests}>
          {(rows) => (
            <DataTable
              rows={rows}
              empty="No requests are waiting."
              columns={[
                { header: 'Student', cell: (r) => <><strong>{r.studentName}</strong><br /><small className="muted">{r.studentEmail}</small></> },
                { header: 'Course', cell: (r) => r.courseTitle },
                { header: 'Requested', cell: (r) => when(r.requestedAt) },
                {
                  header: 'Action',
                  cell: (r) => (
                    <span className="row-actions" style={{ marginTop: 0 }}>
                      <button className="btn small" disabled={busy === r.id} onClick={() => decide(r.id, 'approve')}>Approve</button>
                      <button className="btn small danger" disabled={busy === r.id} onClick={() => decide(r.id, 'reject')}>Reject</button>
                    </span>
                  ),
                },
              ]}
            />
          )}
        </Async>
      </GlassCard>
    </>
  )
}
