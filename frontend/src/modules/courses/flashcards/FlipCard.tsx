import { motion } from 'motion/react'
import type { Flashcard } from '../api/flashcardsApi'

/** The big card. Click it, or press Space or Enter, to turn it around. */
export function FlipCard({
  card,
  flipped,
  onFlip,
}: {
  card: Flashcard
  flipped: boolean
  onFlip: () => void
}) {
  return (
    <motion.div
      className={`flashcard ${flipped ? 'flipped' : ''}`}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      role="button"
      tabIndex={0}
      aria-label={flipped ? `Answer: ${card.back}` : `Question: ${card.front}`}
      onClick={onFlip}
      onKeyDown={(e) => {
        if (e.key !== ' ' && e.key !== 'Enter') return
        e.preventDefault()
        onFlip()
      }}
    >
      <div className="flashcard-inner">
        <div className="flashcard-face">
          <small>Question</small>
          <span>{card.front}</span>
        </div>
        <div className="flashcard-face flashcard-back">
          <small>Answer</small>
          <span>{card.back}</span>
        </div>
      </div>
    </motion.div>
  )
}
