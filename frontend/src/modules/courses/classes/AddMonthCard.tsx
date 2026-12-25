import { CalendarPlus } from 'lucide-react'

/** What AddMonthCard needs. */
type AddMonthCardProps = { title: string; text: string; onClick: () => void }

/** A box with a dashed line, after the months. A click opens the window to add a month. */
export function AddMonthCard({ title, text, onClick }: AddMonthCardProps) {
  return (
    <button type="button" className="add-course-card" onClick={onClick}>
      <span>
        <CalendarPlus size={22} />
      </span>
      <strong>{title}</strong>
      <small>{text}</small>
    </button>
  )
}
