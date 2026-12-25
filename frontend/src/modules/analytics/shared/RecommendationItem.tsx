import { BookOpen } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Recommendation } from '../api/progressApi'
import '../styles/topics.css'
import { PriorityBadge } from './TopicBadges'

/** The parts of a recommendation that are shown. A lecturer sees it without links. */
type Tip = Pick<Recommendation, 'topicName' | 'priority' | 'reason'> & Partial<Pick<Recommendation, 'resources'>>

/** One recommendation with links to study material. */
export function RecommendationItem({ rec, actions }: { rec: Tip; actions?: ReactNode }) {
  return (
    <div className="tip">
      <div className="rec-head">
        <strong>{rec.topicName}</strong>
        <PriorityBadge priority={rec.priority} />
      </div>
      <p>{rec.reason}</p>
      {rec.resources?.length ? (
        <div className="tip-links">
          {rec.resources.slice(0, 3).map((r) => (
            <Link key={`${r.kind}${r.id}`} to={r.link}>
              <BookOpen size={14} /> {r.title}
            </Link>
          ))}
        </div>
      ) : null}
      {actions ? <div className="tip-actions">{actions}</div> : null}
    </div>
  )
}
