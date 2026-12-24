import { Plus, Users } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { plural } from '../../../lib/format'
import type { CoursePackage } from '../api/packagesApi'
import { AskForClassModal } from './AskForClassModal'
import { classLook } from './classLook'
import type { ClassId } from './usePlace'

/** What ClassCards needs. */
type ClassCardsProps = {
  courseId: number
  classes: CoursePackage[]
  chosen: ClassId
  /** Show the button for lessons without a month. */
  showOpen: boolean
  student: boolean
  /** The lecturer can ask an admin for one more class. */
  canAsk: boolean
  onChoose: (id: ClassId) => void
}

/** How many months a class has. A student sees how many of them are open. */
function monthText(item: CoursePackage, student: boolean) {
  if (item.monthCount === 0) return 'No months yet'
  const months = plural(item.monthCount, 'month')
  return student ? `${item.openMonthCount} of ${months} open` : months
}

/** The classes of a course as a row of buttons: theory, revision, paper. */
export function ClassCards(props: ClassCardsProps) {
  const { courseId, classes, chosen, showOpen, student, canAsk, onChoose } = props
  const [asking, setAsking] = useState(false)
  const button = (id: ClassId, icon: ReactNode, name: string, text: string) => (
    <button
      key={id}
      type="button"
      className={`class-button ${chosen === id ? 'chosen' : ''}`}
      aria-pressed={chosen === id}
      onClick={() => onChoose(id)}
    >
      {icon}
      <span>
        <strong>{name}</strong>
        <small>{text}</small>
      </span>
    </button>
  )
  return (
    <div className="class-row" role="group" aria-label="Class">
      {classes.map((item) => {
        const Icon = classLook[item.kind].icon
        return button(item.id, <Icon size={20} />, item.name, monthText(item, student))
      })}
      {showOpen ? button('open', <Users size={20} />, 'For every student', 'No month needed') : null}
      {canAsk ? (
        <button type="button" className="class-ask" onClick={() => setAsking(true)}>
          <Plus size={16} /> Ask for a class
        </button>
      ) : null}
      {asking ? <AskForClassModal courseId={courseId} onClose={() => setAsking(false)} /> : null}
    </div>
  )
}
