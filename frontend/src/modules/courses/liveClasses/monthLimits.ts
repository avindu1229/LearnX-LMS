/** The first and the last minute of a month, for the date field. */
export function monthLimits(period?: string) {
  if (!period) return {}
  const [year, month] = period.split('-').map(Number)
  return { min: `${period}-01T00:00`, max: `${period}-${new Date(year, month, 0).getDate()}T23:59` }
}
