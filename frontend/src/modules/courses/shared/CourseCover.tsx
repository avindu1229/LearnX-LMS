import type { ReactNode } from 'react'
import { courseColor, subjectLook } from './courseLook'
import { coverArt } from './coverArt'

/**
 * The cover picture of a course: its colour and a line drawing of its subject.
 * No photo is needed, so every new course looks good from the first minute.
 */
export function CourseCover({
  course,
  note,
  children,
}: {
  course: { id: number; courseCode?: string; grade?: number | null; subject: { name: string } }
  /** The small text. Without it, the grade and the code. */
  note?: string
  children?: ReactNode
}) {
  const { icon: Icon, art } = subjectLook(course.subject.name)
  return (
    <div className="cover" style={{ '--cover': courseColor(course.id) } as React.CSSProperties}>
      <svg className="cover-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMid slice" aria-hidden>
        {coverArt[art]}
      </svg>
      <span className="cover-icon">
        <Icon size={20} />
      </span>
      <span className="cover-text">
        <strong>{course.subject.name}</strong>
        <small>
          {note ?? (course.grade ? `Grade ${course.grade} · ${course.courseCode}` : course.courseCode)}
        </small>
      </span>
      {children}
    </div>
  )
}
