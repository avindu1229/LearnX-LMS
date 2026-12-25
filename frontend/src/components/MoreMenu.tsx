import { type LucideIcon, MoreVertical } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

/** One line in the menu. */
export type MenuAction = { label: string; icon: LucideIcon; onClick: () => void; disabled?: boolean }

/** One button with three dots. A click opens a small menu, so a page does not need many buttons. */
export function MoreMenu({ name, actions }: { name: string; actions: MenuAction[] }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  // A click outside the menu, or the Escape key, closes it.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <span className="more-menu" ref={ref}>
      <button
        type="button"
        className="icon-btn"
        title="More"
        aria-label={`More for ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <MoreVertical size={18} />
      </button>
      {open ? (
        <span className="dropdown" role="menu" onClick={() => setOpen(false)}>
          {actions.map(({ label, icon: Icon, onClick, disabled }) => (
            <button key={label} type="button" role="menuitem" disabled={disabled} onClick={onClick}>
              <Icon size={16} /> {label}
            </button>
          ))}
        </span>
      ) : null}
    </span>
  )
}
