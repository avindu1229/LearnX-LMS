import { ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { SelectField } from '../../../components/FormFields'
import { formatLkr } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type CatalogCourse, marketplaceApi } from '../api/marketplaceApi'

/** One course in the marketplace, with an "Add to cart" button. */
export function CatalogCard({ course, onAdded }: { course: CatalogCourse; onAdded: () => void }) {
  const [pricingId, setPricingId] = useState(course.periods[0]?.pricingId ?? 0)
  const [busy, setBusy] = useState(false)
  const chosen = course.periods.find((p) => p.pricingId === pricingId)
  const add = async () => {
    setBusy(true)
    try {
      await marketplaceApi.addToCart(pricingId)
      notify.success(`${course.title} added to your cart`)
      onAdded()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card className="exam-card">
      <div className="row-between">
        <span className="muted">
          {course.courseCode}
          {course.subject ? ` · ${course.subject.name}` : ''}
        </span>
        {course.myStatus !== 'NONE' ? (
          <Badge
            value={
              course.myStatus === 'ACTIVE'
                ? 'ACTIVE'
                : course.myStatus === 'PENDING'
                  ? 'PENDING'
                  : 'SCHEDULED'
            }
            label={
              course.myStatus === 'ACTIVE'
                ? 'Registered'
                : course.myStatus === 'PENDING'
                  ? 'Payment pending'
                  : 'In cart'
            }
          />
        ) : null}
      </div>
      <h3 style={{ margin: '0.4rem 0' }}>{course.title}</h3>
      <p className="muted" style={{ margin: 0 }}>
        {course.lecturer.fullName} · {course.topicCount} topics
      </p>
      {course.description ? <p style={{ marginTop: '0.5rem' }}>{course.description}</p> : null}
      {course.periods.length === 0 ? (
        <p className="muted">Not open for registration yet.</p>
      ) : (
        <div className="row" style={{ alignItems: 'end', marginTop: '0.75rem' }}>
          <SelectField label="Month" value={pricingId} onChange={(e) => setPricingId(Number(e.target.value))}>
            {course.periods.map((p) => (
              <option key={p.pricingId} value={p.pricingId}>
                {p.label} · {formatLkr(p.price)}
              </option>
            ))}
          </SelectField>
          <Button onClick={add} loading={busy} disabled={!chosen}>
            <ShoppingCart size={16} />
            Add to cart
          </Button>
        </div>
      )}
    </Card>
  )
}
