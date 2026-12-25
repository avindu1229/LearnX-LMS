import type { ClassStudent } from '../api/classApi'
import { trendLabel } from '../shared/progressLabels'
import '../styles/people.css'

/** What StudentButton needs. `chosen` is true for the student that is open. */
type StudentButtonProps = { student: ClassStudent; chosen?: boolean; onClick: () => void }

/** The first letters of the first and last name: "Nimali Silva" is "NS". */
const initials = (name: string) => {
  const words = name.split(' ')
  return `${words[0][0]}${words.length > 1 ? words[words.length - 1][0] : ''}`.toUpperCase()
}

/** One student in a list: picture, name, average and weak topics. Click to see more. */
export function StudentButton({ student, chosen, onClick }: StudentButtonProps) {
  const weak = student.weakTopics
  return (
    <button
      type="button"
      data-student
      className={`person ${chosen ? 'on' : ''}`}
      aria-pressed={chosen}
      onClick={onClick}
    >
      <span className="avatar" aria-hidden>
        {initials(student.fullName)}
      </span>
      <span className="person-name">
        <strong>{student.fullName}</strong>
        <small>{trendLabel[student.trend]}</small>
      </span>
      <span className="person-score">
        <strong>{student.overallPercentage == null ? 'No results' : `${student.overallPercentage}%`}</strong>
        {weak ? <small>{weak === 1 ? '1 weak topic' : `${weak} weak topics`}</small> : null}
      </span>
    </button>
  )
}
