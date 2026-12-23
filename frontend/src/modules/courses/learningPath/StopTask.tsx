import { CheckCircle2, ChevronRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

/** What StopTask needs. Give `to` for a link to a page, or `onClick` to open a window. */
type StopTaskProps = {
  icon: LucideIcon
  title: string
  detail: string
  done?: boolean
  ai?: boolean
  to?: string
  onClick?: () => void
}

/** One thing to do in a topic. The whole row can be clicked. Violet means AI. */
export function StopTask({ icon: Icon, title, detail, done, ai, to, onClick }: StopTaskProps) {
  const look = `task ${done ? 'done' : ''} ${ai ? 'task-ai' : ''}`
  const inside = (
    <>
      <span className="task-icon">{done ? <CheckCircle2 size={18} /> : <Icon size={18} />}</span>
      <span className="task-text">
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <ChevronRight size={16} />
    </>
  )
  return to ? (
    <Link className={look} to={to}>
      {inside}
    </Link>
  ) : (
    <button className={look} onClick={onClick}>
      {inside}
    </button>
  )
}
