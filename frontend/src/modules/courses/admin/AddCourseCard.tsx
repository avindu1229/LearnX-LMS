import { Plus } from 'lucide-react'

/** The empty card at the start of the course cards. A click opens the form for a new course. */
export function AddCourseCard({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button type="button" className="add-course-card" onClick={onClick}>
      <span>
        <Plus size={24} />
      </span>
      <strong>New course</strong>
      <small>{text}</small>
    </button>
  )
}
