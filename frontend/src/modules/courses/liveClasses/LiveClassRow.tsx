import { Lock, Video } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatDateTime, formatMonth } from '../../../lib/format'
import type { LiveClass } from '../api/liveClassesApi'

/** What LiveClassRow needs. `buttons` are the edit and delete buttons of the lecturer. */
type LiveClassRowProps = { live: LiveClass; showCourse?: boolean; buttons?: ReactNode }

/** One live class: when it starts, and a button to join. A closed month shows a lock. */
export function LiveClassRow({ live, showCourse, buttons }: LiveClassRowProps) {
  const month = live.period ? `${formatMonth(live.period)}, ${live.packageName}` : 'Every student'
  return (
    <li>
      {live.isOpen ? <Video size={18} /> : <Lock size={18} />}
      <div className="list-main">
        <strong>{live.title}</strong>
        <small className="muted">
          {formatDateTime(live.startsAt)} · {live.minutes} minutes · {showCourse ? live.courseTitle : month}
        </small>
      </div>
      {live.joinLink ? (
        <a className="btn btn-primary btn-sm" href={live.joinLink} target="_blank" rel="noreferrer noopener">
          Join class
        </a>
      ) : (
        <span className="muted small">Not in your months</span>
      )}
      {buttons}
    </li>
  )
}
