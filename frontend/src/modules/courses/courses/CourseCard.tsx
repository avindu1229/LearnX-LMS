import { ArrowRight, Layers, Users } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { plural } from '../../../lib/format'
import type { CourseSummary } from '../api/coursesApi'
import { type CourseProgress, percent } from '../api/learningPathApi'
import { SaleStatus } from '../coursePage/SaleStatus'
import { CourseCover } from '../shared/CourseCover'

/** What a course card needs. */
type CourseCardProps = { c: CourseSummary; progress?: CourseProgress; lecturer: boolean }

/** One course in the course list. With `progress` it is a student's card, without it a lecturer's card. */
export function CourseCard({ c, progress, lecturer }: CourseCardProps) {
  return (
    <Link to={`/courses/${c.id}`} className="course-card">
      <CourseCover course={c}>
        {progress ? null : <Badge value={c.hiddenReason ? 'HIDDEN' : c.status} />}
      </CourseCover>
      <div className="course-card-body">
        <h3>{c.title}</h3>
        <div className="meta">
          {progress ? (
            <span>{c.lecturer.fullName}</span>
          ) : (
            <span>
              <Users size={14} /> {plural(c.studentCount, 'student')}
            </span>
          )}
          <span>
            <Layers size={14} /> {plural(c.topicCount, 'topic')}
          </span>
        </div>
        {progress ? <CardProgress progress={progress} /> : null}
        {lecturer && c.status !== 'ARCHIVED' ? <SaleStatus course={c} /> : null}
      </div>
    </Link>
  )
}

/** How far the student is, and what a click does. */
function CardProgress({ progress }: { progress: CourseProgress }) {
  const done = percent(progress.doneCount, progress.materialCount)
  return (
    <>
      <div className="progress">
        <span style={{ width: `${done}%` }} />
      </div>
      <div className="row-between small">
        <span className="muted">
          {progress.doneCount} of {progress.materialCount} materials read
        </span>
        <strong className="course-card-go">
          {done === 0 ? 'Start' : done === 100 ? 'Practise' : 'Continue'} <ArrowRight size={14} />
        </strong>
      </div>
    </>
  )
}
