import type { Month } from '../api/monthsApi'
import { Choices } from '../shared/Choices'

/** The year of a month, like 2026. */
export const yearOf = (period: string) => period.slice(0, 4)

/** What YearChoice needs. */
type YearChoiceProps = { months: Month[]; year: string; onChange: (year: string) => void }

/** Buttons to choose a year. They show only when the class has months in more than one year. */
export function YearChoice({ months, year, onChange }: YearChoiceProps) {
  const years = [...new Set(months.map((month) => yearOf(month.period)))].sort()
  if (years.length < 2) return null
  return (
    <Choices
      label="Year"
      value={year}
      options={years.map((value) => ({ value, label: value }))}
      onChange={onChange}
    />
  )
}
