import { Star } from 'lucide-react'
import type { PathStop } from '../api/learningPathApi'

/** The three stars of a topic: read, practised, mastered. */
export function StopStars({ stars, size = 14 }: { stars: PathStop['stars']; size?: number }) {
  const list = [
    { on: stars.read, title: 'Read all materials' },
    { on: stars.practised, title: 'Finish one practice' },
    { on: stars.mastered, title: 'Score 80% or more in practice' },
  ]
  const count = list.filter((star) => star.on).length
  return (
    <span className="stop-stars" role="img" aria-label={`${count} of 3 stars`}>
      {list.map((star) => (
        <span key={star.title} title={star.title}>
          <Star size={size} className={star.on ? 'on' : ''} />
        </span>
      ))}
    </span>
  )
}
