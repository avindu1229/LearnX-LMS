import { toDateInput } from './lessonLook'

/** What DayPicker needs. `used` are the days that already have a lesson. All days look like 2026-12-24. */
type DayPickerProps = { period: string; value: string; used: string[]; onChoose: (day: string) => void }

/** The names above the calendar. A week starts on Monday. */
const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** A small calendar of one month. The lecturer clicks the day of the lesson. */
export function DayPicker({ period, value, used, onChoose }: DayPickerProps) {
  const [year, month] = period.split('-').map(Number)
  const dayCount = new Date(year, month, 0).getDate()
  // How many boxes stay empty before day 1. Sunday is 0 in JavaScript, but the last day here.
  const emptyBoxes = (new Date(year, month - 1, 1).getDay() + 6) % 7
  const today = toDateInput(new Date())
  return (
    <div className="day-picker">
      {weekDays.map((name) => (
        <small key={name}>{name}</small>
      ))}
      {Array.from({ length: dayCount }, (_, i) => {
        const day = `${period}-${String(i + 1).padStart(2, '0')}`
        const looks = [
          day === value ? 'on' : '',
          day === today ? 'today' : '',
          used.includes(day) ? 'used' : '',
        ]
        return (
          <button
            key={day}
            type="button"
            className={looks.join(' ')}
            style={i === 0 ? { gridColumnStart: emptyBoxes + 1 } : undefined}
            aria-pressed={day === value}
            aria-label={new Date(`${day}T00:00`).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'long',
            })}
            onClick={() => onChoose(day)}
          >
            {i + 1}
          </button>
        )
      })}
    </div>
  )
}
