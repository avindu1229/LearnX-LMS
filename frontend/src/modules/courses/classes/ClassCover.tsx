import type { CourseSummary } from '../api/coursesApi'
import type { PackageKind } from '../api/packagesApi'
import { subjectLook } from '../shared/courseLook'
import { coverArt } from '../shared/coverArt'
import { classLook } from './classLook'

/** What ClassCover needs. `title` is the big text, `note` the small text above it. */
type ClassCoverProps = { course: CourseSummary; kind: PackageKind; title: string; note: string }

/** The coloured top of a class card: the colour of the class, and the drawing of the course. */
export function ClassCover({ course, kind, title, note }: ClassCoverProps) {
  const { icon: Icon, color } = classLook[kind]
  return (
    <div className="class-cover" style={{ '--cover': color } as React.CSSProperties}>
      <svg className="cover-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMid slice" aria-hidden>
        {coverArt[subjectLook(course.subject.name).art]}
      </svg>
      <span className="class-cover-note">
        <Icon size={15} /> {note}
      </span>
      <strong>{title}</strong>
    </div>
  )
}
