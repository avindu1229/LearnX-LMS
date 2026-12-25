import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { monthsApi } from '../api/monthsApi'
import { nextFreeMonth } from './classLook'
import { MonthGrid } from './MonthGrid'
import { MonthModal } from './MonthModal'
import type { MonthPrices } from './monthPrices'
import { monthLink } from './usePlace'

/** What ClassMonths needs. Only the lecturer gets `prices`. */
type ClassMonthsProps = { courseId: number; classId: number; prices?: MonthPrices }

/** The months of the chosen class. A click on a month opens its own page. */
export function ClassMonths({ courseId, classId, prices }: ClassMonthsProps) {
  const navigate = useNavigate()
  const state = useApi(() => monthsApi.classPage(classId), [classId])
  // The month in the "Add a month" window. null means the window is closed.
  const [adding, setAdding] = useState<string | null>(null)
  return (
    <Loader state={state}>
      {({ months }) => (
        <section className="stack">
          <div>
            <h2 className="section-title">Months</h2>
            <p className="muted section-hint">
              {prices ? 'Click a month to add or change its lessons.' : 'Click a month to see its lessons.'}
            </p>
          </div>
          {months.length === 0 && !prices ? (
            <p className="month-empty">This class has no months yet.</p>
          ) : (
            <MonthGrid
              courseId={courseId}
              months={months}
              prices={prices}
              onAdd={(period) => setAdding(period ?? nextFreeMonth(months))}
            />
          )}
          {prices && adding ? (
            <MonthModal
              courseId={courseId}
              classId={classId}
              months={months}
              prices={prices}
              start={adding}
              onClose={() => setAdding(null)}
              // The new month opens at once, so the lecturer can add lessons.
              onSaved={(period) => navigate(monthLink(courseId, classId, period))}
            />
          ) : null}
        </section>
      )}
    </Loader>
  )
}
