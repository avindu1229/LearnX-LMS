import { TextField } from '../../../components/FormFields'
import { monthLimits } from './monthLimits'

/** What LiveTimeField needs. `value` is a date with a time, like 2026-12-24T18:30. */
type LiveTimeFieldProps = {
  /** Set when the date is already chosen. Then only the time is asked. */
  day?: string
  period?: string
  value: string
  onChange: (value: string) => void
}

/** When a live class starts: only the time, or the date and the time. */
export function LiveTimeField({ day, period, value, onChange }: LiveTimeFieldProps) {
  if (day)
    return (
      <TextField
        label="Start time"
        name="time"
        type="time"
        required
        value={value.slice(11)}
        onChange={(e) => onChange(`${day}T${e.target.value}`)}
      />
    )
  return (
    <TextField
      label="Date and time"
      name="startsAt"
      type="datetime-local"
      required
      {...monthLimits(period)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
