import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { CourseSummary } from '../api/coursesApi'
import type { PackageKind } from '../api/packagesApi'
import { subjectLook } from '../shared/courseLook'
import { coverArt } from '../shared/coverArt'
import { classLook } from './classLook'

/** What ClassHero needs. `back` is the page one step up. */
type ClassHeroProps = {
  course: CourseSummary
  kind: PackageKind
  back: { to: string; label: string }
  title: string
  text: ReactNode
  actions?: ReactNode
}

/** The big top of a class page and of a month page. */
export function ClassHero({ course, kind, back, title, text, actions }: ClassHeroProps) {
  return (
    <header
      className="course-hero class-hero"
      style={{ '--cover': classLook[kind].color } as React.CSSProperties}
    >
      <svg className="cover-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMid meet" aria-hidden>
        {coverArt[subjectLook(course.subject.name).art]}
      </svg>
      <div className="course-hero-main">
        <Link className="class-hero-back" to={back.to}>
          <ArrowLeft size={15} /> {back.label}
        </Link>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {actions ? <div className="hero-actions">{actions}</div> : null}
    </header>
  )
}
