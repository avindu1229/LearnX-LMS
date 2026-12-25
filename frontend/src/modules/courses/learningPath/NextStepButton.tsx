import { BookOpen, ListChecks, Star, Trophy } from 'lucide-react'
import { Link } from 'react-router'
import { type NextStep, practiceLink } from './nextStep'

/** The one big button on the course page. It always shows what to do now. */
export function NextStepButton({
  step,
  onOpenMaterial,
}: {
  step: NextStep
  onOpenMaterial: (id: number) => void
}) {
  if (step.kind === 'finished')
    return (
      <span className="next-finished">
        <Trophy size={18} /> You have every star in the topics that are open for you!
      </span>
    )
  if (step.kind === 'read')
    return (
      <button className="btn btn-primary btn-shine" onClick={() => onOpenMaterial(step.material.id)}>
        <BookOpen size={16} /> Next: read “{step.material.title}”
      </button>
    )
  const master = step.kind === 'master'
  return (
    <Link className="btn btn-primary btn-shine" to={practiceLink(step.stop)}>
      {master ? <Star size={16} /> : <ListChecks size={16} />}
      {master ? 'Next: get the third star in ' : 'Next: practise '}
      {step.stop.topic.name}
    </Link>
  )
}
