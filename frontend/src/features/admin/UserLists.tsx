import { Async, DataTable, GlassCard, PageHeader, StatusBadge, shortDate } from '../../shared/components/ui.tsx'
import { useAsync } from '../../shared/useAsync.ts'
import { adminApi } from './adminApi.ts'

export function StudentsPage() {
  const students = useAsync(adminApi.students)
  return (
    <>
      <PageHeader title="Students" subtitle="Everyone registered as a student." />
      <GlassCard>
        <Async state={students}>
          {(rows) => (
            <DataTable
              rows={rows}
              empty="No students have registered yet."
              columns={[
                { header: 'Name', cell: (s) => s.fullName },
                { header: 'Email', cell: (s) => s.email },
                { header: 'Courses', cell: (s) => s.enrolments },
                { header: 'Joined', cell: (s) => shortDate(s.joinedAt) },
              ]}
            />
          )}
        </Async>
      </GlassCard>
    </>
  )
}

export function TeachersPage() {
  const teachers = useAsync(adminApi.teachers)
  return (
    <>
      <PageHeader title="Teachers" subtitle="Everyone who registered as a teacher, with their approval status." />
      <GlassCard>
        <Async state={teachers}>
          {(rows) => (
            <DataTable
              rows={rows}
              empty="No teachers have registered yet."
              columns={[
                { header: 'Name', cell: (t) => t.fullName },
                { header: 'Email', cell: (t) => t.email },
                { header: 'Subject', cell: (t) => t.subject ?? '—' },
                { header: 'Courses', cell: (t) => t.courses },
                { header: 'Status', cell: (t) => <StatusBadge status={t.status} /> },
                { header: 'Joined', cell: (t) => shortDate(t.joinedAt) },
              ]}
            />
          )}
        </Async>
      </GlassCard>
    </>
  )
}
