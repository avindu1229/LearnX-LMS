import { Gauge } from 'lucide-react'
import { Card } from '../../../components/Card'
import type { Readiness } from '../api/studyPlanApi'
import { RateBar } from '../shared/RateBar'
import '../styles/readiness.css'

/** The three levels and where they start and end. */
const levels = [
  { id: 'NOT_READY', text: 'Not ready, under 50' },
  { id: 'ALMOST_READY', text: 'Almost, 50 to 74' },
  { id: 'READY', text: 'Ready, 75 and up' },
]

/** Where the score is on the scale, and which numbers make the score. */
export function ReadinessScoreCard({ readiness }: { readiness: Readiness }) {
  const { topicPerformance, recentPerformance, practicePerformance, weakTopicPenalty } = readiness.components
  const score = Number(readiness.readiness)
  const parts = [
    { label: 'Topics in this exam', value: topicPerformance },
    { label: 'Recent exams', value: recentPerformance },
    { label: 'Practice', value: practicePerformance },
  ]
  return (
    <Card title="How your score is made" icon={Gauge}>
      <div className="stack">
        <div className="ready-scale" role="img" aria-label={`Readiness ${score} out of 100`}>
          <strong className="ready-marker" style={{ left: `clamp(1.6rem, ${score}%, calc(100% - 1.6rem))` }}>
            {score}
          </strong>
          {levels.map((level) => (
            <span key={level.id} className={`level-${level.id} ${level.id === readiness.level ? 'on' : ''}`}>
              {level.text}
            </span>
          ))}
        </div>
        {parts.map((part) => (
          <RateBar
            key={part.label}
            label={part.label}
            percent={part.value ?? 0}
            text={part.value == null ? 'No results yet' : `${part.value}%`}
          />
        ))}
        {weakTopicPenalty ? (
          <div className="row-between">
            <strong>Weak topics</strong>
            <span className="badge badge-red">{weakTopicPenalty} points taken off</span>
          </div>
        ) : null}
      </div>
    </Card>
  )
}
