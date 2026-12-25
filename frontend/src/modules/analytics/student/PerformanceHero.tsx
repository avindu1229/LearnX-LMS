import { ClipboardCheck, Target, TrendingUp, Trophy } from 'lucide-react'
import { plural } from '../../../lib/format'
import type { Performance, TopicPerformance } from '../api/progressApi'
import { HeroChip, HeroChips, PageHero } from '../shared/PageHero'
import { trendLabel } from '../shared/progressLabels'
import { ScoreRing } from '../shared/ScoreRing'

/** The main message for each trend. */
const message = {
  IMPROVING: 'Your marks are going up',
  STABLE: 'Your marks are steady',
  DECLINING: 'Your marks dropped a little',
  NOT_ENOUGH_DATA: 'A good start',
}

/** The banner of My performance: the average, the trend and the best and weakest topic. */
export function PerformanceHero({
  performance,
  topics,
}: {
  performance: Performance
  topics: TopicPerformance[]
}) {
  const weakest = topics[0]
  const best = topics.length > 1 ? topics[topics.length - 1] : undefined
  const change = performance.change
  return (
    <PageHero
      icon={TrendingUp}
      page="My performance"
      title={message[performance.trend]}
      subtitle={weakest ? `The topic that needs you most is ${weakest.topicName}.` : undefined}
      side={<ScoreRing value={Number(performance.overallPercentage)} label="exam average" size={148} />}
    >
      <HeroChips>
        <HeroChip icon={ClipboardCheck}>{plural(performance.assessmentCount, 'exam result')}</HeroChip>
        <HeroChip icon={TrendingUp}>
          {trendLabel[performance.trend]}
          {change ? `, ${change > 0 ? '+' : ''}${change} points` : ''}
        </HeroChip>
        {best ? (
          <HeroChip icon={Trophy}>
            Best: {best.topicName} {best.percentage}%
          </HeroChip>
        ) : null}
        {weakest ? (
          <HeroChip icon={Target}>
            Focus: {weakest.topicName} {weakest.percentage}%
          </HeroChip>
        ) : null}
      </HeroChips>
    </PageHero>
  )
}
