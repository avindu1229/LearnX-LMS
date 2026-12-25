/** A short date for charts and small labels: "22 Dec". */
export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** The short name of the day: "Mon". */
export const weekday = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short' })

/** Today as "2026-12-24", in the time of this computer. */
export const todayText = () => new Date().toLocaleDateString('en-CA')

/** How far away a date is, in words: "today", "tomorrow", "in 6 days". */
export function daysAway(iso: string): string {
  const midnight = (date: Date) => new Date(date).setHours(0, 0, 0, 0)
  const days = Math.round((midnight(new Date(iso)) - midnight(new Date())) / 86_400_000)
  if (days <= 0) return 'today'
  return days === 1 ? 'tomorrow' : `in ${days} days`
}
