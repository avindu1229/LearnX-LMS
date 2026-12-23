import { Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { ease } from '../../../components/motion/ease'
import { HeroButtons, HeroTrust } from './HeroButtons'
import { HeroMockup } from './HeroMockup'

/** The first screen: the big title and the picture of the app. */
export function HeroSection() {
  return (
    <header className="lp-hero">
      <div className="lp-grid-bg" />
      <motion.div
        className="lp-blob"
        style={{ width: 460, height: 460, background: 'rgb(47 84 235 / 0.22)', left: -140, top: -120 }}
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="lp-blob"
        style={{ width: 380, height: 380, background: 'rgb(6 182 212 / 0.18)', right: -100, top: 40 }}
        animate={{ x: [0, -30, 0], y: [0, 40, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="lp-blob"
        style={{ width: 280, height: 280, background: 'rgb(245 158 11 / 0.14)', left: '40%', bottom: -120 }}
        animate={{ x: [0, 30, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="lp-section lp-hero-grid">
        <div>
          <motion.span
            className="eyebrow"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
          >
            <span className="eyebrow-dot">
              <Sparkles size={13} />
            </span>{' '}
            AI-powered learning, made for Sri Lanka
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease, delay: 0.08 }}
          >
            Learn smarter.
            <br />
            Score higher.
            <br />
            <span className="gradient-text">With AI by your side.</span>
          </motion.h1>
          <motion.p
            className="lead"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease, delay: 0.18 }}
          >
            LearnX brings your courses, exams, progress and a personal AI tutor together in one calm, focused
            place. For students, lecturers and administrators.
          </motion.p>
          <HeroButtons />
          <HeroTrust />
        </div>
        <HeroMockup />
      </div>
    </header>
  )
}
