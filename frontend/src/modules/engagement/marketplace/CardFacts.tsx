import { BookOpen, FileText } from 'lucide-react'
import { plural } from '../../../lib/format'
import type { CatalogCourse } from '../api/marketplaceApi'

/** The first letters of a name: "Nimal Perera" gives "NP". */
const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')

/** The title, the lecturer, the classes and how much is inside. */
export function CardFacts({ course }: { course: CatalogCourse }) {
  return (
    <>
      <h3>{course.title}</h3>
      <div className="market-lecturer">
        <span className="avatar-sm" aria-hidden>
          {initials(course.lecturer.fullName)}
        </span>
        <span>
          <strong>{course.lecturer.fullName}</strong>
          <small className="muted">Lecturer</small>
        </span>
      </div>
      {course.description ? <p className="market-about">{course.description}</p> : null}
      <div className="class-tags">
        {course.classes.map((name) => (
          <span key={name} className="class-tag">
            {name}
          </span>
        ))}
      </div>
      <div className="meta">
        <span>
          <BookOpen size={14} />
          {plural(course.topicCount, 'topic')}
        </span>
        <span>
          <FileText size={14} />
          {plural(course.lessonCount, 'lesson')}
        </span>
      </div>
    </>
  )
}
