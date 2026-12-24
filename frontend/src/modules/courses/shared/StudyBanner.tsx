import type { ReactNode } from 'react'
import { studyArt } from './studyArt'

/** The big top of a study page. `ai` makes it violet, because violet always means AI. */
export function StudyBanner({
  title,
  subtitle,
  art,
  ai,
  actions,
  side,
}: {
  title: string
  subtitle: string
  art: keyof typeof studyArt
  ai?: boolean
  actions?: ReactNode
  side?: ReactNode
}) {
  const color = ai ? 'var(--ai)' : 'var(--cover-1)'
  return (
    <header className="course-hero study-banner" style={{ '--cover': color } as React.CSSProperties}>
      <svg className="cover-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMid meet" aria-hidden>
        {studyArt[art]}
      </svg>
      <div className="course-hero-main">
        <h1>{title}</h1>
        <p>{subtitle}</p>
        {actions ? <div className="hero-actions">{actions}</div> : null}
      </div>
      {side ? <div className="course-hero-side">{side}</div> : null}
    </header>
  )
}

/** A big number with a few words, for the right side of the banner. */
export function BannerNumber({ value, label }: { value: number; label: string }) {
  return (
    <div className="banner-number">
      <strong>{value}</strong>
      <small>{label}</small>
    </div>
  )
}
