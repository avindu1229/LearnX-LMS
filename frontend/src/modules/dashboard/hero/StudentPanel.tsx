import { Flame, Zap } from 'lucide-react'
import { motion } from 'motion/react'
import { CountUp } from '../../../components/motion/CountUp'
import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'
import { HeroRing, PanelSkeleton } from './HeroRing'

/** On the right for students: the weekly goal and the streak. */
export function StudentPanel() {
  const { data } = useApi(dashboardApi.student, [])
  if (!data) return <PanelSkeleton />
  const { level, streak, week } = data
  const pct = Math.round((level.current / level.target) * 100)
  return (
    <>
      <div className="hero-panel-row">
        <HeroRing value={pct}>
          <small>Level</small>
          <strong>{level.level}</strong>
        </HeroRing>
        <div className="hero-panel-stats">
          <div>
            <Zap size={15} className="hp-ico hp-amber" />
            <span>
              <strong>
                <CountUp value={level.xp} />
              </strong>{' '}
              XP in total
            </span>
          </div>
          <div>
            <Flame size={15} className="hp-ico hp-flame" />
            <span>
              <strong>{streak.current}-day</strong> streak
            </span>
          </div>
          <small>
            {level.target - level.current} XP to level {level.level + 1}
          </small>
        </div>
      </div>
      <div className="hero-week">
        {week.map((d, i) => (
          <motion.span
            key={d.date}
            className={`hero-day ${d.done ? 'done' : ''} ${d.today ? 'today' : ''}`}
            title={d.done ? 'Studied' : 'Not yet'}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.6 + i * 0.06, type: 'spring', stiffness: 400, damping: 18 }}
          >
            <i>{d.done ? '✓' : ''}</i>
            {d.day}
          </motion.span>
        ))}
      </div>
    </>
  )
}
