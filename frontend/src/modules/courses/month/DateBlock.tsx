/** The date of a lesson as a small calendar leaf: weekday, day and month. */
export function DateBlock({ date }: { date: Date }) {
  const part = (options: Intl.DateTimeFormatOptions) => date.toLocaleDateString('en-GB', options)
  return (
    <time className="date-block" dateTime={date.toISOString()}>
      <small>{part({ weekday: 'short' })}</small>
      <strong>{date.getDate()}</strong>
      <small>{part({ month: 'short' })}</small>
    </time>
  )
}
