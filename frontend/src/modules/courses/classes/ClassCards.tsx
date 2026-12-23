import { MessageSquarePlus, Users } from 'lucide-react'
import { useState } from 'react'
import { formatDateTime, plural } from '../../../lib/format'
import type { CoursePackage } from '../api/packagesApi'
import { AskForClassModal } from './AskForClassModal'
import { classLook } from './classLook'
import { AddCard, PickCard } from './PickCard'
import type { ClassId } from './usePlace'

/** What ClassCards needs. */
type ClassCardsProps = {
  courseId: number
  classes: CoursePackage[]
  chosen: ClassId
  /** Show the card for lessons without a month. */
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

/** Step 1: the classes of a course as cards. Theory, revision, paper. */
export function ClassCards(props: ClassCardsProps) {
  const { courseId, classes, chosen, showOpen, student, canAsk, onChoose } = props
  const [asking, setAsking] = useState(false)
  return (
    <section>
      <h2 className="pick-title">Class</h2>
      <div className="pick-row">
        {classes.map((item) => {
          const { icon: Icon, color } = classLook[item.kind]
          return (
            <PickCard
              key={item.id}
              icon={<Icon size={20} />}
              title={item.name}
              color={color}
              chosen={chosen === item.id}
              onClick={() => onChoose(item.id)}
            >
              <small>{monthText(item, student)}</small>
              {item.nextLiveAt ? (
                <small className="pick-live">Live {formatDateTime(item.nextLiveAt)}</small>
              ) : null}
            </PickCard>
          )
        })}
        {showOpen ? (
          <PickCard
            icon={<Users size={20} />}
            title="For every student"
            chosen={chosen === 'open'}
            onClick={() => onChoose('open')}
          >
            <small>No month needed</small>
          </PickCard>
        ) : null}
        {canAsk ? (
          <AddCard
            icon={<MessageSquarePlus size={18} />}
            title="Ask for a class"
            onClick={() => setAsking(true)}
          />
        ) : null}
      </div>
      {asking ? <AskForClassModal courseId={courseId} onClose={() => setAsking(false)} /> : null}
    </section>
  )
}
