import { Store } from 'lucide-react'
import { Button } from '../../../components/Button'
import type { PricingRow } from '../../engagement/api/marketplaceApi'
import type { CourseDetail } from '../api/coursesApi'
import { NextSteps } from './NextSteps'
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
  const steps = [
    { done: ready, name: 'Add a month', help: 'Choose the month, its price and the first topic below.' },
    { done: hasLessons, name: 'Add lessons', help: 'Click a month below, then "Add lesson".' },
    { done: published, name: 'Publish', help: 'Then students can buy this course.' },
  ]
  return (
    <section className="sale-bar">
      <NextSteps steps={steps} />
      {ready && !published ? (
        <Button loading={busy} onClick={() => setStatus('PUBLISHED')}>
          Publish course
        </Button>
      ) : null}
    </section>
  )
}
