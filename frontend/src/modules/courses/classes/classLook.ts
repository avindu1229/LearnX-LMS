import { BookOpen, FileQuestion, type LucideIcon, RefreshCw, Shapes } from 'lucide-react'
import type { Month } from '../api/monthsApi'
import type { PackageKind } from '../api/packagesApi'

/** The colour and the icon of each type of class. So a paper class looks the same on every page. */
export const classLook: Record<PackageKind, { icon: LucideIcon; color: string }> = {
  MAIN: { icon: BookOpen, color: 'var(--cover-3)' },
  REVISION: { icon: RefreshCw, color: 'var(--accent)' },
  PAPER: { icon: FileQuestion, color: 'var(--cover-2)' },
  OTHER: { icon: Shapes, color: 'var(--cover-4)' },
}

/** Today's month, like 2026-12. */
export function thisMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/** The first month from today that the class does not have yet. For another year: from its January. */
export function nextFreeMonth(months: Month[], year: number) {
  const now = new Date()
  const start = year === now.getFullYear() ? now.getMonth() : 0
  for (let i = start; ; i++) {
    const date = new Date(year, i, 1)
    const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    if (!months.some((month) => month.period === period)) return period
  }
}
