import { CalendarDays, Plus } from 'lucide-react'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import type { Month } from '../api/monthsApi'
import type { PackageKind } from '../api/packagesApi'
import { MonthCard } from './MonthCard'

/** What MonthGrid needs. Only a lecturer gets the card that adds a month. */
type MonthGridProps = {
  months: Month[]
  year: number
  kind: PackageKind
  student: boolean
  onAdd?: () => void
}

/** The months of one year as cards. */
export function MonthGrid({ months, year, kind, student, onAdd }: MonthGridProps) {
  if (months.length === 0 && !onAdd)
    return (
      <Card>
        <EmptyState title={`No months in ${year}`} icon={CalendarDays}>
          Look at another year with the arrows, or come back later.
        </EmptyState>
      </Card>
    )
  return (
    <Stagger key={year} className="course-grid">
      {months.map((month) => (
        <StaggerItem key={month.id}>
          <MonthCard month={month} kind={kind} student={student} />
        </StaggerItem>
      ))}
      {onAdd ? (
        <StaggerItem>
          <button className="add-course-card" onClick={onAdd}>
            <span>
              <Plus size={22} />
            </span>
            <strong>Add month</strong>
            <small>Then add tutes, papers, recordings and live classes to it.</small>
          </button>
        </StaggerItem>
      ) : null}
    </Stagger>
  )
}
