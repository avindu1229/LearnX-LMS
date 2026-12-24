import { Lock, Video } from 'lucide-react'
import type { ReactNode } from 'react'
import type { LiveClass } from '../api/liveClassesApi'
import { DateBlock } from './DateBlock'
import { lessonLook } from './lessonLook'

/** What LiveCard needs. `buttons` are for the lecturer. */
type LiveCardProps = { live: LiveClass; date: Date; buttons?: ReactNode }

/** One live class: when it starts, and the button to join it with Zoom. */
export function LiveCard({ live, date, buttons }: LiveCardProps) {
  const { icon: Icon } = lessonLook.LIVE
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return (
    <article className={`lesson-card tone-live ${live.isOpen ? '' : 'locked'} ${live.isOver ? 'over' : ''}`}>
      <DateBlock date={date} />
      <div className="lesson-main">
        <span className="lesson-type">
          <Icon size={14} /> {live.isOver ? 'Live class, finished' : 'Upcoming live class'}
        </span>
        <h3>{live.title}</h3>
        <small className="muted">
          Starts at {time} · {live.minutes} minutes
        </small>
      </div>
      <div className="lesson-foot">
        <JoinButton live={live} />
        {buttons}
      </div>
    </article>
  )
}

/** Join, or the reason why not. */
function JoinButton({ live }: { live: LiveClass }) {
  if (live.isOver) return <span className="muted small">This class is over</span>
  if (!live.joinLink)
    return (
      <span className="lesson-locked">
        <Lock size={14} /> Locked
      </span>
    )
  return (
    <a className="btn btn-primary btn-sm" href={live.joinLink} target="_blank" rel="noreferrer noopener">
      <Video size={14} /> Join with Zoom
    </a>
  )
}
