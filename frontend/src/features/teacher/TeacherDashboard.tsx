import { Link } from '../../shared/components/Link.tsx'
import { Async, Badge, DataTable, GlassCard, PageHeader, StatCard, StatusBadge, when } from '../../shared/components/ui.tsx'
import { useAsync } from '../../shared/useAsync.ts'
import { useAuth } from '../../app/AuthContext.tsx'
import { teacherApi } from './teacherApi.ts'

export function TeacherDashboard() {
  const { user } = useAuth()
  const data = useAsync(teacherApi.dashboard)

  return (
    <>
      <PageHeader title={`Welcome, ${user.fullName.split(' ').slice(0, 2).join(' ')}`} subtitle="Your courses and students at a glance." />
      <Async state={data}>
        {(d) => (
          <>
            <div className="stats">
              <StatCard label="Total courses" value={d.totalCourses} />
              <StatCard label="Total students" value={d.totalStudents} hint="Approved" />
              <StatCard label="Pending student approvals" value={d.pendingEnrolments} />
              <StatCard label="Uploaded materials" value="—" hint="Coming soon" />
            </div>

            <div className="cols">
              <GlassCard>
                <h2>Course overview</h2>
                <DataTable
                  rows={d.courses}
                  empty="No courses are assigned to you yet. An administrator will add them."
                  columns={[
                    { header: 'Course', cell: (c) => c.title },
                    { header: 'Status', cell: (c) => <StatusBadge status={c.status} /> },
                    { header: 'Students', cell: (c) => c.students },
                    { header: 'Pending', cell: (c) => c.pendingRequests },
                  ]}
                />
                <div className="row-actions">
                  <Link to="/teacher/courses" className="btn small secondary">All courses</Link>
                  <Link to="/teacher/requests" className="btn small">Review requests</Link>
                </div>
              </GlassCard>

              <GlassCard>
                <h2>Student progress overview</h2>
                <Badge tone="info">Coming Soon</Badge>
                <p className="muted small">Detailed progress and analytics will appear here once assessments are built.</p>
                <h2>Recent activities</h2>
                {d.recentActivities.length === 0 && <p className="muted small">No activity yet.</p>}
                {d.recentActivities.map((a, i) => (
                  <div className="list-item" key={i}><div><strong>{a.text}</strong><small>{when(a.at)}</small></div></div>
                ))}
              </GlassCard>
            </div>
          </>
        )}
      </Async>
    </>
  )
}
