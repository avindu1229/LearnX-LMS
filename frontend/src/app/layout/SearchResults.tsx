import { CornerDownLeft } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import type { NavItem } from '../types'

/** What SearchResults needs. */
type SearchResultsProps = {
  results: NavItem[]
  text: string
  active: number
  setActive: Dispatch<SetStateAction<number>>
  go: (item?: NavItem) => void
}

/** The pages that fit the text. */
export function SearchResults({ results, text, active, setActive, go }: SearchResultsProps) {
  return (
    <ul role="listbox">
      {results.length === 0 ? (
        <li className="muted" style={{ padding: '0.8rem' }}>
          No pages match “{text}”.
        </li>
      ) : null}
      {results.map((item, i) => {
        const Icon = item.icon
        return (
          <li key={item.to}>
            <button
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(item)}
            >
              {Icon ? <Icon size={17} /> : null}
              {item.label}
              <small>{i === active ? <CornerDownLeft size={14} /> : item.group}</small>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
