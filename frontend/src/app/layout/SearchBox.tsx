import { Search } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'

/** What SearchBox needs. */
type SearchBoxProps = {
  text: string
  onKey: (e: React.KeyboardEvent) => void
  setText: Dispatch<SetStateAction<string>>
  setActive: Dispatch<SetStateAction<number>>
}

/** The box to type in. */
export function SearchBox({ text, onKey, setText, setActive }: SearchBoxProps) {
  return (
    <div className="palette-input">
      <Search size={18} />
      <input
        autoFocus
        placeholder="Search pages…"
        value={text}
        onKeyDown={onKey}
        onChange={(e) => {
          setText(e.target.value)
          setActive(0)
        }}
        aria-label="Search pages"
      />
      <kbd>Esc</kbd>
    </div>
  )
}
