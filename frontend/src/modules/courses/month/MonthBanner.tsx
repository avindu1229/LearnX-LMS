import { BookOpen, CheckCircle2, Layers } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatMonth } from '../../../lib/format'
import type { LessonsData } from '../api/monthsApi'
import { BannerFacts } from '../shared/BannerFacts'
import { courseColor, subjectLook } from '../shared/courseLook'
import { coverArt } from '../shared/coverArt'

/** What MonthBanner needs. `actions` are the buttons of the lecturer. */
type MonthBannerProps = { data: LessonsData; period: string; student: boolean; actions?: ReactNode }

/** The big top of a month page: the month, the course, and how much is inside. */
export function MonthBanner({ data, period, student, actions }: MonthBannerProps) {
  const { course, topics, lessons, liveClasses } = data
  const { icon: Icon, art } = subjectLook(course.subject.name)
  const facts = [
    { icon: Layers, name: 'Topic', value: topics.length },
    { icon: BookOpen, name: 'Lesson', value: lessons.length + liveClasses.length },
  ]
  const finished = lessons.filter((lesson) => lesson.isCompleted).length
  return (
    <header
      className="course-hero subject-banner"
      style={{ '--cover': courseColor(course.id) } as React.CSSProperties}
    >
      <svg className="cover-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMid meet" aria-hidden>
        {coverArt[art]}
      </svg>
      <div className="course-hero-main">
        <span className="row course-hero-top">
          <Icon size={16} /> {course.title}
          {data.class ? ` · ${data.class.name}` : ''}
        </span>
        <h1>{formatMonth(period)}</h1>
        {student && data.isOpen && lessons.length > 0 ? (
          <p className="month-finished">
            <CheckCircle2 size={16} /> {finished} of {lessons.length} read or watched
          </p>
        ) : (
          <p>{course.lecturer.fullName}</p>
        )}
        {actions}
      </div>
      <BannerFacts facts={facts} />
    </header>
  )
}
