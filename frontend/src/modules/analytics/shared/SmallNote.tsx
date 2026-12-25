import { Info } from 'lucide-react'
import type { ReactNode } from 'react'

/** A quiet line that explains what the numbers mean. */
export function SmallNote({ children }: { children: ReactNode }) {
  return (
    <p className="m4-note">
      <Info size={15} /> <span>{children}</span>
    </p>
  )
}
