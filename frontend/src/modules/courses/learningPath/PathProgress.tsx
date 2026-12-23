import { Star } from 'lucide-react'
import { ProgressRing } from '../../../components/charts/ProgressRing'
import { percent } from '../api/learningPathApi'
import { isEmpty, type Stop, starCount } from './nextStep'

/** The ring and the stars on the right side of the banner. */
export function PathProgress({ stops }: { stops: Stop[] }) {
  const ready = stops.filter((stop) => !isEmpty(stop))
  const total = ready.reduce((sum, stop) => sum + stop.progress.materialCount, 0)
  const done = ready.reduce((sum, stop) => sum + stop.progress.doneCount, 0)
  const stars = ready.reduce((sum, stop) => sum + starCount(stop), 0)
  return (
    <>
      <ProgressRing value={percent(done, total)} size={120} label="read" color="var(--brand-cyan)" />
      <span className="path-stars">
        <Star size={16} /> {stars} of {ready.length * 3} stars
      </span>
    </>
  )
}
