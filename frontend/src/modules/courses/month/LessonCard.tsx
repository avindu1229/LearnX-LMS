import { CheckCircle2, Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '../../../components/Badge'
import type { Material } from '../api/materialsApi'
import { langLabel } from '../materials/materialLook'
import { DateBlock } from './DateBlock'
import { lessonLook } from './lessonLook'

/** What LessonCard needs. A locked lesson cannot be opened. */
type LessonCardProps = {
  material: Material
  date: Date
  locked: boolean
  onOpen: () => void
  /** The buttons of the lecturer. */
  buttons?: ReactNode
}

/** One tute, paper or recording, with its date. */
export function LessonCard({ material, date, locked, onOpen, buttons }: LessonCardProps) {
  const { name, icon: Icon, tone } = lessonLook[material.lessonType]
  const open = { TUTE: 'Read', PAPER: 'Open paper', RECORDING: 'Watch' }[material.lessonType]
  return (
    <article className={`lesson-card ${tone} ${locked ? 'locked' : ''}`}>
      <DateBlock date={date} />
      <div className="lesson-main">
        <span className="lesson-type">
          <Icon size={14} /> {name}
          {material.status === 'DRAFT' ? <Badge value="DRAFT" /> : null}
          {material.isCompleted ? (
            <em>
              <CheckCircle2 size={13} /> Done
            </em>
          ) : null}
        </span>
        <h3>{material.title}</h3>
        <small className="muted">
          {material.topicName} · {langLabel(material.language)}
        </small>
      </div>
      <div className="lesson-foot">
        {locked ? (
          <span className="lesson-locked">
            <Lock size={14} /> Locked
          </span>
        ) : (
          <button className="btn btn-secondary btn-sm" onClick={onOpen}>
            {open}
          </button>
        )}
        {buttons}
      </div>
    </article>
  )
}
