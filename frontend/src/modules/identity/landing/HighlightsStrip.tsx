import { motion } from 'motion/react'
import { reveal } from './reveal'

/** Four numbers in a row. */
export function HighlightsStrip() {
  return (
    <section className="lp-strip">
      <div className="lp-section lp-strip-inner">
        {[
          ['3', 'dashboards: student, lecturer, admin'],
          ['24/7', 'AI tutor that knows your course'],
          ['3', 'languages: English, සිංහල, Singlish'],
          ['100%', 'online: learn from anywhere'],
        ].map(([big, small], i) => (
          <motion.div
            key={small}
            className="lp-strip-item"
            {...reveal}
            transition={{ ...reveal.transition, delay: i * 0.08 }}
          >
            <b className="gradient-text">{big}</b>
            <span>{small}</span>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
