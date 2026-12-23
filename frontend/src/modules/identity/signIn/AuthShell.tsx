import { motion } from 'motion/react'
import { type ReactNode, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Logo } from '../../../components/Logo'
import { AuthSidePanel } from './AuthSidePanel'
import { slides } from './AuthSlides'

/**
 * Frame for the public sign-in / sign-up pages: a brand panel on the left with
 * rotating highlights, and the form on the right. On phones only the form is shown.
 */
export function AuthShell({
  title,
  subtitle,
  wide,
  topLink,
  children,
}: {
  title: string
  subtitle?: ReactNode
  wide?: boolean
  topLink?: ReactNode
  children: ReactNode
}) {
  const [slide, setSlide] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => setSlide((s) => (s + 1) % slides.length), 5500)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="auth">
      <AuthSidePanel slide={slide} setSlide={setSlide} />

      <main className="auth-main">
        <div className="auth-top">
          <Link to="/" className="brand">
            <Logo />
          </Link>
          <span>{topLink}</span>
        </div>
        <motion.div
          className={`auth-form ${wide ? 'wide' : ''}`}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1>{title}</h1>
          {subtitle ? <p className="lead">{subtitle}</p> : <div style={{ height: '1rem' }} />}
          {children}
        </motion.div>
      </main>
    </div>
  )
}
