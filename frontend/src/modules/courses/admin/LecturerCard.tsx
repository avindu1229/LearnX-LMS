import { Badge } from '../../../components/Badge'
import type { CourseSummary } from '../api/coursesApi'
import { courseColor } from '../shared/courseLook'
import { initials } from '../shared/initials'
import { LecturerButtons } from './LecturerButtons'
import { LecturerClasses } from './LecturerClasses'

/** What LecturerCard needs. */
type LecturerCardProps = {
  course: CourseSummary
  onEdit: () => void
  onHide: () => void
  onChanged: () => void
}

/** One lecturer in a course: who, for which grade, how many students, the classes, and the buttons of the admin. */
export function LecturerCard({ course, onEdit, onHide, onChanged }: LecturerCardProps) {
  return (
    <article className="lecturer-card" style={{ '--cover': courseColor(course.id) } as React.CSSProperties}>
      <header className="lecturer-top">
        <span className="lecturer-photo" aria-hidden>
          {initials(course.lecturer.fullName)}
        </span>
        <div className="lecturer-name">
          <h3>{course.lecturer.fullName}</h3>
          <small>
            {course.title} · {course.courseCode}
          </small>
        </div>
        <Badge value={course.hiddenReason ? 'HIDDEN' : course.status} />
      </header>
      {course.hiddenReason ? <p className="hidden-reason">Hidden: {course.hiddenReason}</p> : null}
      <dl className="lecturer-numbers">
        <div>
          <dd>{course.studentCount}</dd>
          <dt>{course.studentCount === 1 ? 'Student' : 'Students'}</dt>
        </div>
        <div>
          <dd>{course.topicCount}</dd>
          <dt>{course.topicCount === 1 ? 'Topic' : 'Topics'}</dt>
        </div>
        <div>
          <dd>{course.grade ?? 'All'}</dd>
          <dt>{course.grade ? 'Grade' : 'Grades'}</dt>
        </div>
      </dl>
      <LecturerClasses courseId={course.id} />
      <LecturerButtons course={course} onEdit={onEdit} onHide={onHide} onChanged={onChanged} />
    </article>
  )
}
