import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import '../styles/hero.css'
import '../styles/layout.css'

/** What PageHero needs. `side` is the picture or ring on the right. */
type PageHeroProps = {
  icon: LucideIcon
  page: string
  title: string
  subtitle?: ReactNode
  look?: 'student' | 'lecturer' | 'ai'
  side?: ReactNode
  children?: ReactNode
}

/** The extra class for each look. Violet is only for AI. */
const lookClass = { student: '', lecturer: 'role-lecturer', ai: 'tone-ai' }

/** The banner of an analytics page: the page name, the main message and one big number. */
export function PageHero({
  icon: Icon,
  page,
  title,
  subtitle,
  look = 'student',
  side,
  children,
}: PageHeroProps) {
  return (
    <section className={`hero-banner m4-hero ${lookClass[look]}`}>
      <div className="hero-main">
        <span className="m4-hero-page">
          <Icon size={16} /> {page}
        </span>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
        {children}
      </div>
      {side}
    </section>
  )
}

/** The row of small facts in the banner. */
export function HeroChips({ children }: { children: ReactNode }) {
  return <div className="m4-chips">{children}</div>
}

/** One small fact in the banner. */
export function HeroChip({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="m4-chip">
      <Icon size={14} /> {children}
    </span>
  )
}
