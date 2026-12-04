import { useAuth } from '../../app/AuthContext.tsx'
import { Link } from '../../shared/components/Link.tsx'
import { Async, Badge, GlassCard, PageHeader, StatCard } from '../../shared/components/ui.tsx'
import { useAsync } from '../../shared/useAsync.ts'
import { studentApi } from './studentApi.ts'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

function Soon({ title, text }: { title: string; text: string }) {
  return (
    <GlassCard>
      <h2>{title}</h2>
      <Badge tone="info">Coming Soon</Badge>
      <p className="muted small">{text}</p>
    </GlassCard>
  )
}

export function StudentDashboard() {
  const { user } = useAuth()
  const data = useAsync(studentApi.dashboard)

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.fullName.split(' ')[0]}`}
        subtitle="Here's what's happening with your learning."
        actions={<Link to="/student/courses" className="btn">Browse courses</Link>}
      />
      <Async state={data}>
        {(d) => (
          <>
            <div className="stats">
              <StatCard label="Enrolled courses" value={d.enrolledCount} />
              <StatCard label="Available courses" value={d.availableCount} />
              <StatCard label="Waiting for approval" value={d.pendingCount} />
              <StatCard label="Learning progress" value="—" hint="Coming soon" />
            </div>

            <GlassCard>
              <h2>Continue learning</h2>
              {d.enrolledCourses.length === 0 ? (
                <p className="muted">You are not enrolled in any course yet. <Link to="/student/courses">Find a course</Link> and ask to join.</p>
              ) : (
                <div className="card-grid">
                  {d.enrolledCourses.map((c) => (
                    <article className="glass course-card" key={c.id}>
                      <strong>{c.title}</strong>
                      <small className="muted">{c.teacherName}</small>
                      <Badge tone="good">Enrolled</Badge>
                      <small className="muted">Lessons and progress tracking are coming soon.</small>
                    </article>
                  ))}
                </div>
              )}
            </GlassCard>

            <div className="cols even">
              <Soon title="Upcoming assessments" text="Quizzes and tests will be listed here once assessments are built." />
              <Soon title="Recent announcements" text="Announcements from your teachers will appear here." />
            </div>
          </>
        )}
      </Async>
    </>
  )
}
