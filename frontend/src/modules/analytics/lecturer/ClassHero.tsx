import { ChartColumn } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ClassOverview } from '../api/classApi'
import { PageHero } from '../shared/PageHero'
import { ScoreRing } from '../shared/ScoreRing'

/** Says in one sentence if the class goes up or down since the first exam. */
function headline(overview: ClassOverview): string {
  const { trend } = overview
  if (trend.length === 0) return 'No results yet'
  const change = Math.round(trend[trend.length - 1].average - trend[0].average)
  if (change > 0) return `Up ${change} points since the first exam`
  if (change < 0) return `Down ${-change} points since the first exam`
  return 'Steady since the first exam'
}

/** The banner of Class analytics: the class average and the topic to teach again. */
export function ClassHero({ overview, picker }: { overview: ClassOverview; picker: ReactNode }) {
  const weakest = overview.weakestTopics[0]
  return (
    <PageHero
      look="lecturer"
      icon={ChartColumn}
      page="Class analytics"
      title={headline(overview)}
      subtitle={
        weakest
          ? `The weakest topic is ${weakest.topicName}, with ${weakest.studentsWeak} of ${weakest.studentsAssessed} students weak.`
          : 'Numbers fill in after you release an exam.'
      }
      side={
        overview.classAverage == null ? null : (
          <ScoreRing value={Number(overview.classAverage)} label="class average" size={148} />
        )
      }
    >
      {picker}
    </PageHero>
  )
}
