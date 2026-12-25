import { BookOpen, CalendarCheck, Clock, ListChecks, Plus } from 'lucide-react'
import { Button } from '../../../components/Button'
import type { StudyPlan } from '../api/studyPlanApi'
import { shortDate, todayText } from '../shared/dates'
import { HeroChip, HeroChips, PageHero } from '../shared/PageHero'
import { ScoreRing } from '../shared/ScoreRing'

/** The banner of the study plan: which day it is and how much is done. */
export function PlanHero({ plan, days, onNew }: { plan: StudyPlan; days: string[]; onNew: () => void }) {
  const done = plan.items.filter((task) => task.status === 'DONE').length
  const today = days.indexOf(todayText()) + 1
  const percent = Math.round((100 * done) / Math.max(1, plan.items.length))
  return (
    <PageHero
      icon={CalendarCheck}
      page="Study plan"
      title={today ? `Day ${today} of ${days.length}` : 'Your study plan'}
      subtitle={plan.summary}
      side={<ScoreRing value={percent} label="done" size={148} />}
    >
      <HeroChips>
        {plan.courseTitle ? <HeroChip icon={BookOpen}>{plan.courseTitle}</HeroChip> : null}
        <HeroChip icon={CalendarCheck}>
          {shortDate(plan.startDate)} to {shortDate(plan.endDate)}
        </HeroChip>
        <HeroChip icon={Clock}>{plan.minutesPerDay} min a day</HeroChip>
        <HeroChip icon={ListChecks}>
          {done} of {plan.items.length} tasks done
        </HeroChip>
      </HeroChips>
      <div className="hero-actions">
        <Button variant="secondary" onClick={onNew}>
          <Plus size={16} /> New plan
        </Button>
      </div>
    </PageHero>
  )
}
