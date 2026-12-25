import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { reveal } from './reveal'

/** The last box, with a button to sign up. */
export function FinalSection() {
  return (
    <section className="lp-section" style={{ paddingBottom: '2rem' }}>
      <motion.div className="lp-final" {...reveal}>
        <motion.div
          className="lp-blob"
          style={{ width: 300, height: 300, background: 'rgb(6 182 212 / 0.35)', right: -60, top: -120 }}
          animate={{ x: [0, -30, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="lp-blob"
          style={{ width: 240, height: 240, background: 'rgb(245 158 11 / 0.25)', left: -60, bottom: -120 }}
          animate={{ x: [0, 30, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
        <h2 style={{ position: 'relative' }}>Ready to learn smarter?</h2>
        <p style={{ position: 'relative' }}>
          Create your free LearnX account in under a minute and meet your AI tutor today.
        </p>
        <div
          className="lp-cta"
          style={{ marginTop: '0.5rem', justifyContent: 'center', position: 'relative' }}
        >
          <Link className="btn btn-primary" to="/register">
            Create free account <ArrowRight size={18} />
          </Link>
          <Link className="btn btn-secondary" to="/login">
            Sign in
          </Link>
        </div>
      </motion.div>
    </section>
  )
}
