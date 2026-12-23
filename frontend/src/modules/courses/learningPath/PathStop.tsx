import { Check, Hourglass } from 'lucide-react'
import { motion } from 'motion/react'
import { isDone, isEmpty, type Stop } from './nextStep'
import { stopPlace } from './roadShape'
import { StopStars } from './StopStars'

/** One circle on the road with the topic name under it. Click it to see what is inside. */
export function PathStop({
  stop,
  index,
  isNext,
  isOpen,
  onOpen,
}: {
  stop: Stop
  index: number
  isNext: boolean
  isOpen: boolean
  onOpen: () => void
}) {
  const place = stopPlace(index)
  const look = isEmpty(stop) ? 'empty' : isDone(stop) ? 'done' : isNext ? 'next' : ''
  return (
    <div className="stop-place" style={{ left: `${place.x}%`, top: place.y }}>
      <motion.button
        className={`stop ${look} ${isOpen ? 'open' : ''}`}
        aria-pressed={isOpen}
        onClick={onOpen}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.08 * index, type: 'spring', stiffness: 260, damping: 18 }}
      >
        <span className="stop-circle">
          {look === 'done' ? <Check size={28} /> : look === 'empty' ? <Hourglass size={22} /> : index + 1}
        </span>
        <span className="stop-label">
          <strong>{stop.topic.name}</strong>
          {isEmpty(stop) ? <small>Coming soon</small> : <StopStars stars={stop.progress.stars} />}
        </span>
        {isNext ? <span className="stop-here">You are here</span> : null}
      </motion.button>
    </div>
  )
}
