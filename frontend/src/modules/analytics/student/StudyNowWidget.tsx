import { Target } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { useApi } from '../../../lib/useApi'
import { progressApi } from '../api/progressApi'
import { PriorityBadge } from '../shared/TopicBadges'

/** Student dashboard card: the single most useful next step. */
export function StudyNowWidget() {
  const state = useApi(progressApi.nextAction, [])
  return (
    <Card
      title="What should I study now?"
      icon={Target}
      actions={
        <Link to="/student/study-plan" className="small">
          Study plan
        </Link>
      }
    >
      <Loader state={state}>
        {({ action }) =>
          action === null ? (
            <EmptyState title="You are on track">
              Nothing new to study right now. Try a practice set to stay sharp.
            </EmptyState>
          ) : (
            <div className="study-now">
              <PriorityBadge priority={action.priority} />
              <h3>
                {action.topicName}
                {action.percentage != null ? ` · ${action.percentage}%` : ''}
              </h3>
              <p>{action.reasons[0]}</p>
              <div className="row">
                {action.steps.slice(0, 3).map((s, i) => (
                  <Link
                    key={s.kind}
                    to={s.link}
                    className={`btn ${i === 0 ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                  >
                    {s.label}
                  </Link>
                ))}
              </div>
            </div>
          )
        }
      </Loader>
    </Card>
  )
}
