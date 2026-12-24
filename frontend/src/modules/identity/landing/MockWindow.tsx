import { motion } from 'motion/react'
import { ease } from '../../../components/motion/ease'

/** The drawn app window. */
export function MockWindow() {
  return (
    <div className="mock-window">
      <div className="mock-side">
        <i className="on" />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="mock-body">
        <div className="mock-banner">
          <small>TUESDAY</small>Good morning, Nethmi 👋
        </div>
        <div className="mock-row">
          <div className="mock-tile">
            Courses<b>5</b>
          </div>
          <div className="mock-tile">
            Avg score<b>78%</b>
          </div>
          <div className="mock-tile">
            Streak<b>🔥 7</b>
          </div>
        </div>
        <div className="mock-bars">
          {[40, 65, 50, 80, 70, 95, 75].map((h, i) => (
            <motion.span
              key={i}
              initial={{ height: 0 }}
              animate={{ height: `${h}%` }}
              transition={{ duration: 0.8, ease, delay: 0.6 + i * 0.07 }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
