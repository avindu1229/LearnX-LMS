import { Link } from '../../shared/components/Link.tsx'
import { Async, BarChart, DataTable, GlassCard, PageHeader, StatCard, money, when } from '../../shared/components/ui.tsx'
import { useAsync } from '../../shared/useAsync.ts'
import { adminApi } from './adminApi.ts'

export function AdminDashboard() {
  const stats = useAsync(adminApi.stats)

  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="A live overview of the platform." />
      <Async state={stats}>
        {(s) => (
          <>
            <div className="stats">
              <StatCard label="Total students" value={s.totalStudents} />
              <StatCard label="Total teachers" value={s.totalTeachers} hint="Approved teachers" />
              <StatCard label="Total courses" value={s.totalCourses} />
              <StatCard label="Pending approvals" value={s.pendingTeacherApprovals} hint="Teacher requests" />
              <StatCard label="Monthly revenue" value={money(s.monthlyRevenue)} hint="From approved enrolments" />
              <StatCard label="Total enrolments" value={s.totalEnrolments} hint="Approved" />
            </div>

            <div className="cols">
              <GlassCard>
                <h2>Revenue overview</h2>
                <p className="muted small">Last 6 months, based on approved enrolments.</p>
                <BarChart data={s.revenueByMonth.map((m) => ({ label: m.month.slice(0, 3), value: m.amount }))} format={money} />
              </GlassCard>

              <GlassCard>
                <h2>User management overview</h2>
                <div className="list-item"><div><strong>Students</strong></div><span>{s.users.students}</span></div>
                <div className="list-item"><div><strong>Approved teachers</strong></div><span>{s.users.activeTeachers}</span></div>
                <div className="list-item"><div><strong>Pending teachers</strong></div><span>{s.users.pendingTeachers}</span></div>
                <div className="list-item"><div><strong>Rejected teachers</strong></div><span>{s.users.rejectedTeachers}</span></div>
                <div className="list-item"><div><strong>Admins</strong></div><span>{s.users.admins}</span></div>
                <div className="row-actions">
                  <Link to="/admin/approvals" className="btn small">Review approvals</Link>
                  <Link to="/admin/students" className="btn small secondary">Students</Link>
                  <Link to="/admin/teachers" className="btn small secondary">Teachers</Link>
                </div>
              </GlassCard>
            </div>

            <GlassCard>
              <h2>Recent activities</h2>
              <DataTable
                rows={s.recentActivities}
                empty="Nothing has happened yet."
                columns={[
                  { header: 'Activity', cell: (a) => a.text },
                  { header: 'When', cell: (a) => when(a.at) },
                ]}
              />
            </GlassCard>
          </>
        )}
      </Async>
    </>
  )
}
