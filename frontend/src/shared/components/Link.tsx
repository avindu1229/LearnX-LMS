import type { MouseEvent, ReactNode } from 'react'
import { navigate } from '../router.ts'

export function Link({ to, className, onClick, children }: { to: string; className?: string; onClick?: () => void; children: ReactNode }) {
  function handle(event: MouseEvent) {
    // Leave new-tab and modified clicks to the browser.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    onClick?.()
    navigate(to)
  }

  return (
    <a href={to} className={className} onClick={handle}>
      {children}
    </a>
  )
}
