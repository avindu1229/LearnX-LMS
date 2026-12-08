import { motion } from 'motion/react'
import { BookOpen, ChevronRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { useCurrentUser } from '../../app/AuthContext'
import { chartColors } from '../../components/charts'
import { Badge, Card, EmptyState, Loader, PageHeader } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { coursesApi, type CourseSummary } from './api'

export function CourseTable({ courses }: { courses: CourseSummary[] }) {
  if (courses.length === 0) return <EmptyState title="No courses yet" />
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Code</th><th>Course</th><th>Subject</th><th>Lecturer</th><th>Status</th></tr></thead>
        <tbody>
          {courses.map((c) => (
            <tr key={c.id}>
              <td>{c.courseCode}</td>
              <td><strong>{c.title}</strong></td>
              <td>{c.subjectName}</td>
              <td>{c.lecturerName}</td>
              <td><Badge value={c.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Module 2 starter page (owner: M2). */
export function MyCoursesPage() {
  const user = useCurrentUser()
  const state = useApi(coursesApi.mine, [])
  return (
    <>
      <PageHeader title="My courses" subtitle={user.role === 'lecturer' ? 'Courses you teach.' : 'Courses you are enrolled in.'} />
      <Card><Loader state={state}>{(courses) => <CourseTable courses={courses} />}</Loader></Card>
    </>
  )
}

/** Course colour: picked from the course id so a course always has the same colour. */
const courseColor = (id: number) => chartColors[id % chartColors.length]

export function MyCoursesWidget() {
  const state = useApi(coursesApi.mine, [])
  return (
    <Card title="My courses" icon={BookOpen} actions={<Link to="/courses">See all</Link>}>
      <Loader state={state}>
        {(courses) => courses.length === 0 ? <EmptyState title="No courses yet" icon={BookOpen}>Courses you join will show up here.</EmptyState> : (
          <div className="course-list">
            {courses.slice(0, 5).map((c, i) => (
              <motion.div key={c.id} className="course-item" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                <span className="course-icon" style={{ background: courseColor(c.id) }}>{c.courseCode.slice(0, 3)}</span>
                <div style={{ minWidth: 0 }}>
                  <strong>{c.title}</strong>
                  <small>{c.courseCode} · {c.lecturerName}</small>
                </div>
                <Badge value={c.status} />
              </motion.div>
            ))}
          </div>
        )}
      </Loader>
    </Card>
  )
}

/** Student dashboard teaser for the AI tutor (violet = AI). */
export function AiTutorWidget() {
  const prompts = ['Explain this week’s lesson simply', 'Quiz me on my weak topic', 'මේ පාඩම සිංහලෙන් පැහැදිලි කරන්න']
  return (
    <Card title="AI tutor" icon={Sparkles} ai actions={<span className="badge badge-violet">Beta</span>}>
      <p className="muted" style={{ marginBottom: '0.75rem' }}>Ask questions about your course materials, in English or Sinhala.</p>
      <div className="list" style={{ gap: '0.4rem' }}>
        {prompts.map((p) => (
          <Link key={p} to="/ai-tutor" className="course-item" style={{ gridTemplateColumns: '1fr auto', color: 'var(--text)', textDecoration: 'none' }}>
            <span>{p}</span><ChevronRight size={16} color="var(--ai)" />
          </Link>
        ))}
      </div>
    </Card>
  )
}
