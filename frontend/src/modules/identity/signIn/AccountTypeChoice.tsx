import { GraduationCap, Presentation } from 'lucide-react'
import { Link } from 'react-router'

/** The two kinds of accounts a person can sign up for. */
const choices = [
  { key: 'student', to: '/register', icon: GraduationCap, title: 'Student', text: 'Start learning right away' },
  {
    key: 'lecturer',
    to: '/register/lecturer',
    icon: Presentation,
    title: 'Lecturer',
    text: 'Apply, then an admin approves you',
  },
]

/** Two cards at the top of the sign-up pages: student or lecturer. */
export function AccountTypeChoice({ selected }: { selected: 'student' | 'lecturer' }) {
  return (
    <nav className="account-types" aria-label="Account type">
      {choices.map((c) => (
        <Link
          key={c.key}
          to={c.to}
          className={`account-type ${c.key === selected ? 'selected' : ''}`}
          aria-current={c.key === selected ? 'page' : undefined}
        >
          <c.icon size={20} />
          <span>
            <strong>{c.title}</strong>
            <small>{c.text}</small>
          </span>
        </Link>
      ))}
    </nav>
  )
}
