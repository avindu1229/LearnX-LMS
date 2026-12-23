import { motion } from 'motion/react'
import type { Dispatch, SetStateAction } from 'react'
import { Link } from 'react-router'
import { Logo } from '../../../components/Logo'
import { AuthChips } from './AuthChips'
import { AuthSlides } from './AuthSlides'

/** The coloured panel on the left. */
export function AuthSidePanel({
  slide,
  setSlide,
}: {
  slide: number
  setSlide: Dispatch<SetStateAction<number>>
}) {
  return (
    <aside className="auth-side">
      <div className="auth-side-grid" />
      <motion.span
        className="auth-side-orb"
        style={{ width: 420, height: 420, background: 'rgb(47 84 235 / 0.55)', left: -120, top: -140 }}
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.span
        className="auth-side-orb"
        style={{ width: 300, height: 300, background: 'rgb(6 182 212 / 0.35)', right: -100, bottom: 40 }}
        animate={{ x: [0, -30, 0], y: [0, -20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.span
        className="auth-side-orb"
        style={{ width: 200, height: 200, background: 'rgb(245 158 11 / 0.25)', left: '40%', bottom: -100 }}
        animate={{ x: [0, 20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      />

      <Link to="/" className="brand">
        <Logo />
      </Link>

      <AuthSlides slide={slide} setSlide={setSlide} />

      <AuthChips />

      <div className="auth-foot">© {new Date().getFullYear()} LearnX · Learn smarter.</div>
    </aside>
  )
}
