import { Target } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { progressApi } from '../api/progressApi'
import { studyPlanApi } from '../api/studyPlanApi'
import { PriorityBadge } from '../shared/TopicBadges'
import { NewPlan } from './NewPlan'
import { PlanView } from './PlanView'

/** Student: the next action and a day-by-day study plan built from weak topics and the next exam. */
export function StudyPlanPage() {
  const next = useApi(progressApi.nextAction, [])
  const plan = useApi(studyPlanApi.studyPlan, [])
  const [building, setBuilding] = useState(false)
  return (
    <>
      <PageHeader
        title="Study plan"
        subtitle="A plan made from your weak topics and your next exam. Tick tasks off as you go."
      />
      <div className="stack">
        <Card title="What should I study now?" icon={Target}>
          <Loader state={next}>
            {({ action }) =>
              !action ? (
                <p className="muted">Nothing urgent. Keep practising, or build a plan below.</p>
              ) : (
                <div className="study-now">
                  <div className="row">
                    <PriorityBadge priority={action.priority} />
                    {action.percentage != null ? (
                      <span className="small muted">Now at {action.percentage}%</span>
                    ) : null}
                  </div>
                  <h3>{action.topicName}</h3>
                  {action.reasons.map((r) => (
                    <p key={r}>{r}</p>
                  ))}
                  <div className="row">
                    {action.steps.map((s, i) => (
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
        <Loader state={plan}>
          {({ plan: p }) =>
            p && !building ? (
              <PlanView
                plan={p}
                onChange={(np) => plan.setData({ plan: np })}
                onNew={() => setBuilding(true)}
              />
            ) : (
              <NewPlan
                onCreated={(np) => {
                  plan.setData({ plan: np })
                  setBuilding(false)
                }}
              />
            )
          }
        </Loader>
      </div>
    </>
  )
}
