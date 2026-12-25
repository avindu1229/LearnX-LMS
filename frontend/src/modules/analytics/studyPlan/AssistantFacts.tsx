import { ShieldCheck } from 'lucide-react'
import { Card } from '../../../components/Card'
import { useApi } from '../../../lib/useApi'
import { progressApi } from '../api/progressApi'
import { studyPlanApi } from '../api/studyPlanApi'
import { daysAway } from '../shared/dates'
import '../styles/assistant.css'

/** What the AI knows about me: only numbers, topic names and exam dates. */
export function AssistantFacts() {
  const performance = useApi(() => progressApi.performance(), [])
  const topics = useApi(() => progressApi.topics(), [])
  const exams = useApi(studyPlanApi.upcomingExams, [])
  const average = performance.data?.overallPercentage
  const weakest = topics.data?.[0]
  const exam = exams.data?.[0]
  const facts = [
    { name: 'Your average', value: average == null ? 'No results yet' : `${average}%` },
    { name: 'Weakest topic', value: weakest ? `${weakest.topicName}, ${weakest.percentage}%` : 'None yet' },
    {
      name: 'Next exam',
      value: exam ? `${exam.title}${exam.startsAt ? `, ${daysAway(exam.startsAt)}` : ''}` : 'None planned',
    },
  ]
  return (
    <Card title="What the AI can see" icon={ShieldCheck} ai>
      <dl className="coach-facts">
        {facts.map((fact) => (
          <div key={fact.name}>
            <dt>{fact.name}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <p className="small muted">
        It gets your scores, topic names and exam dates. It never gets your name, email or student number.
      </p>
    </Card>
  )
}
