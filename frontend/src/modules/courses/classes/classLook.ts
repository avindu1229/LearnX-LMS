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

/** The name of a month without the year, like December. */
export const monthName = (period: string) =>
  new Date(`${period}-01T00:00`).toLocaleDateString('en-GB', { month: 'long' })

/** Today's month, like 2026-12. */
export function thisMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/** The month a page starts with: this month, or the newest one before it. A student starts with an open month. */
export function startMonth(months: Month[]) {
  const open = months.filter((month) => month.isOpen)
  const sorted = (open.length ? open : [...months]).sort((a, b) => a.period.localeCompare(b.period))
  return sorted.findLast((month) => month.period <= thisMonth()) ?? sorted[0]
}

/** The months that the class does not have yet: from one year ago to one year from now. */
export function freeMonths(months: Month[]) {
  const now = new Date()
  const all: string[] = []
  for (let i = -12; i <= 12; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() + i, 1)
    all.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`)
  }
  return all.filter((period) => !months.some((month) => month.period === period))
}

/** The first month from today that the class does not have yet. */
export const nextFreeMonth = (months: Month[]) =>
  freeMonths(months).find((period) => period >= thisMonth()) ?? thisMonth()
