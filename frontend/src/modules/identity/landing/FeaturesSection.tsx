import { motion } from 'motion/react'
import { features } from './landingTexts'
import { reveal } from './reveal'

/** What LearnX can do. */
export function FeaturesSection() {
  return (
    <section id="features" className="lp-block">
      <div className="lp-section">
        <motion.div className="lp-head" {...reveal}>
          <span className="lp-kicker">Features</span>
          <h2>One platform. Everything for learning.</h2>
          <p>Built around how Sri Lankan students actually study, with AI that helps instead of distracts.</p>
        </motion.div>
        <div className="lp-features">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              className={`lp-feature ${'ai' in f ? 'ai' : ''}`}
              {...reveal}
              transition={{ ...reveal.transition, delay: (i % 3) * 0.08 }}
            >
              <span className={`lp-feature-icon tone-${f.tone}`}>
                <f.icon size={22} />
              </span>
              <h3>
                {f.title}{' '}
                {'ai' in f ? (
                  <span className="badge badge-violet" style={{ marginLeft: 4 }}>
                    AI
                  </span>
                ) : null}
              </h3>
              <p>{f.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
