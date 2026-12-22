import { AnimatePresence, motion } from 'motion/react'
import type { Dispatch, SetStateAction } from 'react'

/** The short texts on the left panel. */
export const slides = [
  {
    title: (
      <>
        Your personal <span style={{ color: '#c4b5fd' }}>AI tutor</span>, any time.
      </>
    ),
    text: 'Ask questions about your lessons in English or Sinhala and get answers from your own course materials.',
  },
  {
    title: (
      <>
        Know exactly <span style={{ color: '#7dd3fc' }}>what to study</span> next.
      </>
    ),
    text: 'LearnX finds your weak topics and builds a study plan that fits you.',
  },
  {
    title: (
      <>
        Stay motivated with <span style={{ color: '#fcd34d' }}>streaks & badges</span>.
      </>
    ),
    text: 'Earn XP, keep your streak alive and climb the leaderboard with your classmates.',
  },
]

/** Short texts about LearnX that change by themselves. */
export function AuthSlides({
  slide,
  setSlide,
}: {
  slide: number
  setSlide: Dispatch<SetStateAction<number>>
}) {
  return (
    <div className="auth-quote">
      <div className="auth-slide">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45 }}
          >
            <h2>{slides[slide].title}</h2>
            <p style={{ marginTop: '0.75rem' }}>{slides[slide].text}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="auth-dots">
        {slides.map((_, i) => (
          <button
            key={i}
            className={i === slide ? 'on' : ''}
            onClick={() => setSlide(i)}
            aria-label={`Show highlight ${i + 1}`}
          />
        ))}
      </div>
    </div>
  )
}
