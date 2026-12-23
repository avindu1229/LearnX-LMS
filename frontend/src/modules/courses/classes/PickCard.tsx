import type { ReactNode } from 'react'

/** What PickCard needs. `color` is the colour of the icon and of the chosen card. */
type PickCardProps = {
  icon: ReactNode
  title: string
  chosen?: boolean
  color?: string
  onClick: () => void
  children?: ReactNode
}

/** A small card to choose one class or one month. The chosen card has a coloured border. */
export function PickCard({ icon, title, chosen, color, onClick, children }: PickCardProps) {
  return (
    <button
      type="button"
      className={`pick-card ${chosen ? 'chosen' : ''}`}
      style={color ? ({ '--pick': color } as React.CSSProperties) : undefined}
      aria-pressed={chosen}
      onClick={onClick}
    >
      <span className="pick-icon">{icon}</span>
      <span className="pick-text">
        <strong>{title}</strong>
        {children}
      </span>
    </button>
  )
}

/** The dashed card at the end of a row, to add something. */
export function AddCard({ icon, title, onClick }: { icon: ReactNode; title: string; onClick: () => void }) {
  return (
    <button type="button" className="pick-card add" onClick={onClick}>
      <span className="pick-icon">{icon}</span>
      <span className="pick-text">
        <strong>{title}</strong>
      </span>
    </button>
  )
}
