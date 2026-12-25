import { CalendarCheck } from 'lucide-react'
import { useState } from 'react'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { type StudyPlan, studyPlanApi } from '../api/studyPlanApi'
import { NextStepCard } from '../shared/NextStepCard'
import { PageHero } from '../shared/PageHero'
import { NewPlan } from './NewPlan'
import { PlanView } from './PlanView'

/** Student: a day-by-day study plan built from weak topics and the next exam. */
export function StudyPlanPage() {
  const state = useApi(studyPlanApi.studyPlan, [])
  const [building, setBuilding] = useState(false)

  /** Shows the plan that was just made. */
  const showPlan = (plan: StudyPlan) => {
    state.setData({ plan })
    setBuilding(false)
  }

  return (
    <Loader state={state}>
      {({ plan }) =>
        plan && !building ? (
          <PlanView
            plan={plan}
            onChange={(changed) => state.setData({ plan: changed })}
            onNew={() => setBuilding(true)}
          />
        ) : (
          <>
            <PageHero
              icon={CalendarCheck}
              page="Study plan"
              title="Make a plan you can finish"
              subtitle="Your weak topics and your next exam decide what comes first."
            />
            <div className="m4-split">
              <NewPlan onCreated={showPlan} onCancel={plan ? () => setBuilding(false) : undefined} />
              <NextStepCard />
            </div>
          </>
        )
      }
    </Loader>
  )
}
