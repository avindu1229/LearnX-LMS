import { UserPlus } from 'lucide-react'

/** The empty card after the lecturers. A click opens the window to assign one more lecturer. */
export function AssignCard({ first, onClick }: { first: boolean; onClick: () => void }) {
  return (
    <button type="button" className="add-course-card" onClick={onClick}>
      <span>
        <UserPlus size={22} />
      </span>
      <strong>{first ? 'Assign the first lecturer' : 'Assign another lecturer'}</strong>
      <small>Choose the grade and the classes. Then the lecturer adds the lessons.</small>
    </button>
  )
}
