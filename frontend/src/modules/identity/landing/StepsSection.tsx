import { motion } from 'motion/react'
import { reveal } from './reveal'

/** The three steps to start. */
const steps = [
  {
    title: 'Create your free account',
    text: 'Sign up with your email. Your student ID is created for you automatically.',
  },
  {
    title: 'Join your courses',
    text: 'Pick your subjects and get lessons, materials and exams in one place.',
  },
  {
    title: 'Learn with AI by your side',
    text: 'Ask the AI tutor, take quizzes and watch your progress grow every week.',
  },
]

/** How to start, in three steps. */
export function StepsSection() {
  return (
    <section id="how" className="lp-block" style={{ paddingTop: 0 }}>
      <div className="lp-section">
        <motion.div className="lp-head" {...reveal}>
          <span className="lp-kicker">How it works</span>
          <h2>Start learning in three steps</h2>
        </motion.div>
        <div className="lp-steps">
          {steps.map((s, i) => (
            <motion.div
              key={s.title}
              className="lp-step"
              {...reveal}
              transition={{ ...reveal.transition, delay: i * 0.1 }}
            >
              <span className="lp-step-num">{i + 1}</span>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.35rem' }}>{s.title}</h3>
              <p>{s.text}</p>
            </motion.div>
          ))}
        </div>
        <motion.div className="lp-lang" style={{ marginTop: '2.5rem' }} {...reveal}>
          <span>English</span>
          <span>සිංහල</span>
          <span>Singlish</span>
        </motion.div>
      </div>
    </section>
  )
}
