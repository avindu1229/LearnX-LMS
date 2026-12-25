import { BookOpen, ChevronRight } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { courseColor } from '../shared/courseLook'

/** Dashboard card: my first five courses. */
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
