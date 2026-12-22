import { motion } from 'motion/react'
import { BookOpen, ChevronRight, Layers, Plus, Sparkles, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useCurrentUser } from '../../app/AuthContext'
import { Modal } from '../../components/Modal'
import { Badge, Button, Card, EmptyState, Loader, PageHeader } from '../../components/ui'
import { Stagger, StaggerItem } from '../../components/motion'
import { formatLkr } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { coursesApi, courseColor, type CourseSummary } from './api'
import { CourseForm } from './components/CourseForm'

export function CourseCard({ c, to }: { c: CourseSummary; to: string }) {
  return (
    <Link to={to} className="course-card">
      <div className="course-banner" style={{ background: courseColor(c.id) }} />
      <div className="row-between">
        <span className="badge badge-blue">{c.courseCode}</span>
        <Badge value={c.status} />
      </div>
      <h3>{c.title}</h3>
      <div className="meta">
        <span>
          <BookOpen size={14} />
          {c.subject.name}
        </span>
        <span>
          <Layers size={14} />
          {c.topicCount} topics
        </span>
        <span>
          <Users size={14} />
          {c.studentCount} students
        </span>
      </div>
      <div className="row-between small muted">
        <span>{c.lecturer.fullName}</span>
        <span>{c.priceLkr > 0 ? `${formatLkr(c.priceLkr)} / month` : 'Free'}</span>
      </div>
    </Link>
  )
}

/** Module 2: "My courses" for students (enrolled) and lecturers (teaching). */
export function MyCoursesPage() {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const state = useApi(coursesApi.mine, [])
  const [creating, setCreating] = useState(false)
  const lecturer = user.role === 'lecturer'
  return (
    <>
      <PageHeader
        title="My courses"
        subtitle={
          lecturer
            ? 'Courses you teach. Open one to manage topics, materials and students.'
            : 'Courses you are enrolled in.'
        }
        actions={
          lecturer ? (
            <Button onClick={() => setCreating(true)}>
              <Plus size={16} /> New course
            </Button>
          ) : (
            <Link className="btn btn-secondary" to="/student/register-courses">
              Find more courses
            </Link>
          )
        }
      />
      <Loader state={state}>
        {(courses) =>
          courses.length === 0 ? (
            <Card>
              <EmptyState title="No courses yet" icon={BookOpen}>
                {lecturer ? (
                  'Create your first course to start adding topics and materials.'
                ) : (
                  <>
                    Browse the <Link to="/student/register-courses">course marketplace</Link> to join a
                    course.
                  </>
                )}
              </EmptyState>
            </Card>
          ) : (
            <Stagger className="grid-3">
              {courses.map((c) => (
                <StaggerItem key={c.id}>
                  <CourseCard c={c} to={`/courses/${c.id}`} />
                </StaggerItem>
              ))}
            </Stagger>
          )
        }
      </Loader>
      <Modal open={creating} title="New course" onClose={() => setCreating(false)} wide>
        <CourseForm onSaved={(c) => navigate(`/courses/${c.id}`)} />
      </Modal>
    </>
  )
}

export function MyCoursesWidget() {
  const state = useApi(coursesApi.mine, [])
  return (
    <Card title="My courses" icon={BookOpen} actions={<Link to="/courses">See all</Link>}>
      <Loader state={state}>
        {(courses) =>
          courses.length === 0 ? (
            <EmptyState title="No courses yet" icon={BookOpen}>
              Courses you join will show up here.
            </EmptyState>
          ) : (
            <div className="course-list">
              {courses.slice(0, 5).map((c, i) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link
                    to={`/courses/${c.id}`}
                    className="course-item"
                    style={{ color: 'var(--text)', textDecoration: 'none' }}
                  >
                    <span className="course-icon" style={{ background: courseColor(c.id) }}>
                      {c.courseCode.slice(0, 3)}
                    </span>
                    <div style={{ minWidth: 0, display: 'grid' }}>
                      <strong>{c.title}</strong>
                      <small className="muted">
                        {c.courseCode} · {c.lecturer.fullName} · {c.topicCount} topics
                      </small>
                    </div>
                    <ChevronRight size={16} />
                  </Link>
                </motion.div>
              ))}
            </div>
          )
        }
      </Loader>
    </Card>
  )
}

/** Student dashboard teaser for the AI tutor (violet = AI). */
export function AiTutorWidget() {
  const prompts = [
    'Explain this week’s lesson simply',
    'Quiz me on my weak topic',
    'මේ පාඩම සිංහලෙන් පැහැදිලි කරන්න',
  ]
  const usage = useApi(coursesApi.usage, [])
  return (
    <Card
      title="AI tutor"
      icon={Sparkles}
      ai
      actions={
        usage.data ? (
          <span className="badge badge-violet">
            {usage.data.dailyLimit - usage.data.usedToday} left today
          </span>
        ) : null
      }
    >
      <p className="muted" style={{ marginBottom: '0.75rem' }}>
        Ask questions about your course materials, in English, Sinhala or Singlish.
      </p>
      <div className="list" style={{ gap: '0.4rem' }}>
        {prompts.map((p) => (
          <Link
            key={p}
            to={`/ai-tutor?q=${encodeURIComponent(p)}`}
            className="course-item"
            style={{ gridTemplateColumns: '1fr auto', color: 'var(--text)', textDecoration: 'none' }}
          >
            <span>{p}</span>
            <ChevronRight size={16} color="var(--ai)" />
          </Link>
        ))}
      </div>
    </Card>
  )
}
