import { CheckCircle2, Store } from 'lucide-react'
import { Button } from '../../../components/Button'
import type { PricingRow } from '../../engagement/api/marketplaceApi'
import type { CourseDetail } from '../api/coursesApi'
import { saleSteps } from './saleRules'
import { useCourseStatus } from './useCourseStatus'

/** What SaleSteps needs. */
type SaleStepsProps = { course: CourseDetail; prices: PricingRow[]; onChange: () => void }

/** For the lecturer: one bar that says if students can buy this course, and what to do next. */
export function SaleSteps({ course, prices, onChange }: SaleStepsProps) {
  const { busy, setStatus } = useCourseStatus(course, onChange)
  const { hasTopic, hasPrice, published, onSale } = saleSteps(course, prices)
  const ready = hasTopic && hasPrice
  if (course.status === 'ARCHIVED')
    return (
      <section className="sale-bar">
        <p>
          <strong>This course is archived.</strong> Students cannot see it. Your lessons are safe.
        </p>
        <Button loading={busy} onClick={() => setStatus(ready ? 'PUBLISHED' : 'DRAFT')}>
          Put it back
        </Button>
      </section>
    )
  if (onSale)
    return (
      <section className="sale-bar on">
        <p>
          <Store size={18} /> <strong>On sale.</strong> Students can buy this course in the Course
          marketplace.
        </p>
      </section>
    )
  const hasLessons = course.topics.some((topic) => topic.materialCount > 0)
  return (
    <section className="sale-bar">
      <ol>
        <Step number={1} done={ready} text="Add a month with its price" />
        <Step number={2} done={hasLessons} text="Add lessons in the month" />
        <Step number={3} done={published} text="Publish, so students can buy" />
      </ol>
      {published ? null : (
        <Button
          loading={busy}
          disabled={!ready}
          title={ready ? undefined : 'First add a month with its price'}
          onClick={() => setStatus('PUBLISHED')}
        >
          Publish course
        </Button>
      )}
    </section>
  )
}

/** One step: its number, or a green tick when it is done. */
function Step({ number, done, text }: { number: number; done: boolean; text: string }) {
  return (
    <li className={done ? 'done' : ''}>
      {done ? <CheckCircle2 size={24} aria-label="Done" /> : <span className="topic-number">{number}</span>}
      {text}
    </li>
  )
}
