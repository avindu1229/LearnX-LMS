import type { ReactNode } from 'react'
import type { CourseDetail } from '../api/coursesApi'
import { courseColor, subjectLook } from './courseLook'
import { coverArt } from './coverArt'

/** The big top of a course page: title, lecturer, buttons, and something on the right side. */
export function CourseBanner({
  course,
  badges,
  actions,
  side,
}: {
  course: CourseDetail
  badges?: ReactNode
  actions?: ReactNode
  side?: ReactNode
}) {
  const { icon: Icon, art } = subjectLook(course.subject.name)
  const when = [course.semester, course.academicYear].filter(Boolean).join(' ')
  return (
    <header className="course-hero" style={{ '--cover': courseColor(course.id) } as React.CSSProperties}>
      <svg className="cover-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMid meet" aria-hidden>
        {coverArt[art]}
      </svg>
      <div className="course-hero-main">
        <span className="row course-hero-top">
          <Icon size={16} /> {course.subject.name}
          {course.grade ? ` · Grade ${course.grade}` : ''} · {course.courseCode}
          {badges}
        </span>
        <h1>{course.title}</h1>
        <p>
          {course.lecturer.fullName}
          {when ? ` · ${when}` : ''}
        </p>
        {course.description ? <p className="course-hero-about">{course.description}</p> : null}
        {actions ? <div className="hero-actions">{actions}</div> : null}
      </div>
      {side ? <div className="course-hero-side">{side}</div> : null}
    </header>
  )
}
