import { BookOpen, Flame, Trophy } from 'lucide-react'
import { motion } from 'motion/react'
import { ease } from '../../../components/motion/ease'
import { AiBubble } from './AiBubble'
import { MockWindow } from './MockWindow'

/** A drawing of the app with small floating cards. */
export function HeroMockup() {
  return (
    <motion.div
      className="mock"
      initial={{ opacity: 0, y: 30, rotate: 1.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.9, ease, delay: 0.2 }}
      aria-hidden
    >
      <MockWindow />

      <motion.div
        className="float-card"
        style={{ left: -10, top: 0 }}
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <span className="float-icon tone-amber">
          <Flame size={18} />
        </span>
        <div>
          <strong>7-day streak!</strong>
          <small>Keep it going</small>
        </div>
      </motion.div>
      <motion.div
        className="float-card"
        style={{ right: 0, top: 70 }}
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
      >
        <span className="float-icon tone-green">
          <Trophy size={18} />
        </span>
        <div>
          <strong>#3 on leaderboard</strong>
          <small>Combined Maths</small>
        </div>
      </motion.div>
      <motion.div
        className="float-card"
        style={{ left: -24, bottom: 60 }}
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      >
        <span className="float-icon tone-blue">
          <BookOpen size={18} />
        </span>
        <div>
          <strong>Lesson complete</strong>
          <small>Calculus · Week 4</small>
        </div>
      </motion.div>
      <AiBubble />
    </motion.div>
  )
}
