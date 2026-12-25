import { GraduationCap, Layers, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Subject } from '../api/coursesApi'
import { courseColor, subjectLook } from '../shared/courseLook'
import { coverArt } from '../shared/coverArt'

/** What SubjectBanner needs. */
type SubjectBannerProps = { subject: Subject; topicCount: number; actions: ReactNode }

/** The big top of one course: its drawing and colour, its name, the buttons and three numbers. */
export function SubjectBanner({ subject, topicCount, actions }: SubjectBannerProps) {
  const { icon: Icon, art } = subjectLook(subject.name)
  const facts = [
    { icon: Users, name: 'Lecturer', value: subject.lecturerCount },
    { icon: GraduationCap, name: 'Student', value: subject.studentCount },
    { icon: Layers, name: 'Topic', value: topicCount },
  ]
  return (
    <header
      className="course-hero subject-banner"
      style={{ '--cover': courseColor(subject.id) } as React.CSSProperties}
    >
      <svg className="cover-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMid meet" aria-hidden>
        {coverArt[art]}
      </svg>
      <div className="course-hero-main">
        <div className="subject-name">
          <span className="cover-icon">
            <Icon size={26} />
          </span>
          <div>
            <h1>{subject.name}</h1>
            <p>{subject.description || 'Choose who teaches this course, and which classes they have.'}</p>
          </div>
        </div>
        <div className="hero-actions">{actions}</div>
      </div>
      <dl className="subject-facts">
        {facts.map(({ icon: FactIcon, name, value }) => (
          <div key={name}>
            <dd>{value}</dd>
            <dt>
              <FactIcon size={14} /> {value === 1 ? name : `${name}s`}
            </dt>
          </div>
        ))}
      </dl>
    </header>
  )
}
