import type { Rating } from './useStudy'

/** The four answers to "Did you know it?". The colours go from red to green. */
const ratings: { value: Rating; label: string; hint: string; color: string }[] = [
  { value: 'AGAIN', label: 'I forgot', hint: 'show it again now', color: 'red' },
  { value: 'HARD', label: 'Hard', hint: 'come back soon', color: 'amber' },
  { value: 'GOOD', label: 'I knew it', hint: 'come back later', color: 'blue' },
  { value: 'EASY', label: 'Very easy', hint: 'come back much later', color: 'green' },
]

/** How well did you know it? */
export function RatingButtons({ onRate }: { onRate: (rating: Rating) => void }) {
  return (
    <div className="ratings">
      {ratings.map((rating) => (
        <button
          key={rating.value}
          className="rating"
          style={
            {
              '--strong': `var(--${rating.color})`,
              '--soft': `var(--${rating.color}-soft)`,
            } as React.CSSProperties
          }
          onClick={() => onRate(rating.value)}
        >
          <strong>{rating.label}</strong>
          <small>{rating.hint}</small>
        </button>
      ))}
    </div>
  )
}
