import { useState } from 'react'
import { Badge } from '../../../components/Badge'
import { CourseCover } from '../../courses/shared/CourseCover'
import type { CatalogCourse } from '../api/marketplaceApi'
import type { Payment } from '../api/paymentsApi'
import { CardBuy } from './CardBuy'
import { CardFacts } from './CardFacts'
import { MonthButtons } from './MonthButtons'

/** What CatalogCard needs. */
type CatalogCardProps = {
  course: CatalogCourse
  /** The student pressed "Enrol now", and this is the new order. */
  onOrder: (order: Payment) => void
  /** Something changed, so the list must load again. */
  onChange: () => void
}

/** One course in the marketplace: the cover, the lecturer, the months and the "Enrol now" button. */
export function CatalogCard({ course, onOrder, onChange }: CatalogCardProps) {
  // The first month that the student does not have yet is chosen at the start.
  const first = course.periods.find((m) => m.state === 'NONE') ?? course.periods[0]
  const [chosenId, setChosenId] = useState(first?.pricingId)
  const month = course.periods.find((m) => m.pricingId === chosenId) ?? first
  const subject = course.subject ?? { name: course.title }
  return (
    <article className="course-card market-card">
      <CourseCover course={{ ...course, subject }}>
        {course.myStatus === 'ACTIVE' ? <Badge value="ACTIVE" label="My course" /> : null}
      </CourseCover>
      <div className="course-card-body">
        <CardFacts course={course} />
        <MonthButtons months={course.periods} chosenId={month?.pricingId} onChoose={setChosenId} />
        {month ? (
          <>
            <p className="market-topics">
              {month.topics.length ? (
                <>
                  <strong>You learn:</strong> {month.topics.join(', ')}
                </>
              ) : (
                'The lecturer adds the topics of this month soon.'
              )}
            </p>
            <CardBuy courseId={course.id} month={month} onOrder={onOrder} onChange={onChange} />
          </>
        ) : null}
      </div>
    </article>
  )
}
