import { CheckCircle2, Circle } from 'lucide-react'
import { Button } from '../../../components/Button'
import { useApi } from '../../../lib/useApi'
import { marketplaceApi } from '../../engagement/api/marketplaceApi'
import type { CourseDetail } from '../api/coursesApi'
import { thisMonth } from '../classes/classLook'
import { QuickPrice } from './QuickPrice'
import { saleSteps } from './saleSteps'
import { useCourseStatus } from './useCourseStatus'

/** What ReadyForStudents needs. `tab` is the open tab, so the prices are read again after a visit there. */
type ReadyForStudentsProps = {
  course: CourseDetail
  tab: string
  onOpenLessons: () => void
  onOpenPrices: () => void
  onChange: () => void
}

/** For the lecturer: what is still missing before students can find and buy this course. */
export function ReadyForStudents(props: ReadyForStudentsProps) {
  const { course, tab, onOpenLessons, onOpenPrices, onChange } = props
  const prices = useApi(() => marketplaceApi.pricing(course.id), [course.id, tab])
  const { busy, setStatus } = useCourseStatus(course, onChange)
  if (!prices.data) return null

  const { hasTopic, hasPrice, published, onSale } = saleSteps(course, prices.data)
  if (onSale) return null
  // This month has a price, but it is switched off. The lecturer switches it on in the prices tab.
  const switchedOff = prices.data.some((price) => price.period === thisMonth())
  return (
    <section className="card ready-steps">
      <h2>
        {published ? 'Published, but students cannot buy it yet' : 'Students cannot buy this course yet'}
      </h2>
      <p className="muted">Finish these steps. Then it shows in the Course marketplace.</p>
      <ol>
        <Step done={hasTopic} text="Add a month with at least one topic">
          <Button variant="secondary" className="btn-sm" onClick={onOpenLessons}>
            Open lessons
          </Button>
        </Step>
        <Step done={hasPrice} text="Set a price for this month or a later month">
          {switchedOff ? (
            <Button variant="secondary" className="btn-sm" onClick={onOpenPrices}>
              Open prices
            </Button>
          ) : (
            <QuickPrice courseId={course.id} onSaved={prices.reload} />
          )}
        </Step>
        <Step done={published} text="Publish the course">
          <Button
            className="btn-sm"
            loading={busy}
            disabled={!hasTopic}
            title={hasTopic ? undefined : 'First add a topic'}
            onClick={() => setStatus('PUBLISHED')}
          >
            Publish
          </Button>
        </Step>
      </ol>
    </section>
  )
}

/** One step: a green tick when it is done, or a button to do it. */
function Step({ done, text, children }: { done: boolean; text: string; children: React.ReactNode }) {
  return (
    <li className={done ? 'done' : ''}>
      {done ? <CheckCircle2 size={20} aria-label="Done" /> : <Circle size={20} aria-label="Not done" />}
      <span>{text}</span>
      {done ? null : children}
    </li>
  )
}
