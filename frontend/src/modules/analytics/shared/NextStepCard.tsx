import { ArrowRight, BookOpen, Brain, Layers, type LucideIcon, MessageCircleQuestion, Target } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { useApi } from '../../../lib/useApi'
import { type NextAction, progressApi } from '../api/progressApi'
import { ChallengeList } from '../challenges/ChallengeList'
import { PriorityBadge } from './TopicBadges'

/** The picture for each kind of step. */
const stepIcon: Record<string, LucideIcon> = {
  READ: BookOpen,
  ASK_TUTOR: MessageCircleQuestion,
  PRACTICE: Brain,
  FLASHCARDS: Layers,
}

/** The one topic to study now: the steps to do, and the challenges from classmates. */
export function NextStepCard() {
  const next = useApi(progressApi.nextAction, [])
  return (
    <Card title="Study this now" icon={Target}>
      <Loader state={next}>
        {({ action }) =>
          action ? (
            <NextStep action={action} />
          ) : (
            <>
              <EmptyState title="You are on track">
                Nothing new to study right now. Try a challenge to stay sharp.
              </EmptyState>
              <ChallengeList />
            </>
          )
        }
      </Loader>
    </Card>
  )
}

/** The topic, the reasons and a link for each step. */
function NextStep({ action }: { action: NextAction }) {
  return (
    <div className="next-step">
      <PriorityBadge priority={action.priority} />
      <h3>{action.topicName}</h3>
      {action.reasons.map((reason) => (
        <p key={reason}>{reason}</p>
      ))}
      <ol className="next-steps">
        {action.steps.map((step) => {
          const Icon = stepIcon[step.kind] ?? BookOpen
          return (
            <li key={step.kind}>
              <Link to={step.link}>
                <Icon size={17} /> {step.label} <ArrowRight size={15} />
              </Link>
            </li>
          )
        })}
      </ol>
      <ChallengeList topicId={action.topicId} />
    </div>
  )
}
