import type { Recommendation } from '../api/progressApi'
import { PriorityBadge } from './TopicBadges'

/** One recommendation with links to study material. */
export function RecommendationItem({ rec, actions }: { rec: Recommendation; actions?: React.ReactNode }) {
  return (
    <div className="rec">
      <div className="rec-head">
        <strong>{rec.topicName}</strong>
        <PriorityBadge priority={rec.priority} />
      </div>
      <p>{rec.reason}</p>
      {rec.resources.length ? (
        <div className="row small">
          {rec.resources.slice(0, 3).map((r) => (
            <a key={`${r.kind}${r.id}`} href={r.link}>
              {r.title}
            </a>
          ))}
        </div>
      ) : null}
      {actions ? <div className="row">{actions}</div> : null}
    </div>
  )
}
