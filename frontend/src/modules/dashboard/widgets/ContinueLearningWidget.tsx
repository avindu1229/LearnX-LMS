import { BookOpenCheck, PlayCircle } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { ease } from '../../../components/motion/ease'
import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'

/** Dashboard card: the material that I opened last. */
export function ContinueLearningWidget() {
  const state = useApi(dashboardApi.continueLearning, [])
  return (
    <Card title="Continue learning" icon={PlayCircle} className="card-continue">
      <Loader state={state}>
        {(items) => {
          const c = items[0]
          if (!c)
            return (
              <EmptyState title="Nothing opened yet" icon={BookOpenCheck}>
                <Link to="/courses">Open a course</Link> to start learning.
              </EmptyState>
            )
          return (
            <>
              <div className="cl-hero">
                <motion.div className="cl-thumb" whileHover={{ rotate: -4, scale: 1.05 }}>
                  <BookOpenCheck size={26} />
                </motion.div>
                <div className="cl-info">
                  <small className="muted">
                    {c.courseTitle} · {c.topicName}
                  </small>
                  <strong>{c.title}</strong>
                  <span className="muted">{c.progress}% of this course finished</span>
                </div>
              </div>
              <div className="cl-progress">
                <div className="progress progress-lg">
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: `${c.progress}%` }}
                    transition={{ duration: 1.2, delay: 0.3, ease }}
                  />
                </div>
                <span className="cl-pct">{c.progress}%</span>
              </div>
              <Link to={`/courses/${c.courseId}`} className="btn btn-primary btn-block btn-shine">
                <PlayCircle size={17} />
                Resume
              </Link>
              {items.length > 1 ? (
                <div className="cl-next">
                  <small className="muted">Recently opened</small>
                  {items.slice(1, 3).map((n, i) => (
                    <Link key={n.materialId} to={`/courses/${n.courseId}`} className="cl-next-item">
                      <span>{i + 2}</span>
                      {n.title}
                    </Link>
                  ))}
                </div>
              ) : null}
            </>
          )
        }}
      </Loader>
    </Card>
  )
}
