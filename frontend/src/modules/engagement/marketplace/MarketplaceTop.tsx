import { Search, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { StudyBanner } from '../../courses/shared/StudyBanner'

/** The banner of the marketplace, with the search box and the cart. */
export function MarketplaceTop({ onSearch }: { onSearch: (text: string) => void }) {
  const [text, setText] = useState('')
  return (
    <StudyBanner
      title="Course marketplace"
      subtitle="Choose a course and a month. A month you buy stays open, it never expires."
      art="cards"
      actions={
        <form
          className="market-search"
          onSubmit={(e) => {
            e.preventDefault()
            onSearch(text.trim())
          }}
        >
          <Search size={18} aria-hidden />
          <input
            type="search"
            aria-label="Search courses"
            placeholder="Subject, course or lecturer"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              // An empty box shows all courses again at once.
              if (!e.target.value) onSearch('')
            }}
          />
          <button className="btn btn-primary">Search</button>
        </form>
      }
      side={
        <Link className="btn btn-secondary" to="/student/cart">
          <ShoppingCart size={16} />
          My cart
        </Link>
      }
    />
  )
}
