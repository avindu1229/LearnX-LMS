import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router'
import { plural } from '../../../lib/format'
import type { ClassWithCourse } from '../api/monthsApi'
import { CourseCover } from '../shared/CourseCover'

/** One course to choose, for example Physics: which types of classes it has, and how many lecturers. */
export function BuySubjectCard({ items }: { items: ClassWithCourse[] }) {
  const { subject } = items[0].course
  const names = [...new Set(items.map((item) => item.class.name))]
  const lecturers = new Set(items.map((item) => item.course.lecturer.id)).size
  const grades = [...new Set(items.flatMap((item) => item.course.grade ?? []))].sort((a, b) => a - b)
  return (
    <Link to={`/buy-classes/${subject.id}`} className="course-card class-card">
      <CourseCover
        course={{ id: subject.id, subject }}
        note={grades.length ? `Grade ${grades.join(', ')}` : 'Every grade'}
      />
      <div className="course-card-body">
        <div className="row-between small">
          <span className="muted">{plural(lecturers, 'lecturer')}</span>
          <strong>{items.length === 1 ? '1 class' : `${items.length} classes`}</strong>
        </div>
        <ul className="class-ticks">
          {names.map((name) => (
            <li key={name}>
              <Check size={14} /> {name}
            </li>
          ))}
        </ul>
        <span className="btn btn-primary">
          View classes <ArrowRight size={15} />
        </span>
      </div>
    </Link>
  )
}
