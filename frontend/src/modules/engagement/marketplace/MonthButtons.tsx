import { Check, Clock, ShoppingCart } from 'lucide-react'
import type { MonthOnSale } from '../api/marketplaceApi'

/** The small picture and the words for a month that the student has already. */
const marks = {
  OPEN: { icon: Check, text: 'open for you' },
  PENDING: { icon: Clock, text: 'payment is waiting' },
  IN_CART: { icon: ShoppingCart, text: 'in your cart' },
}

/** The months of a course as buttons. */
export function MonthButtons({
  months,
  chosenId,
  onChoose,
}: {
  months: MonthOnSale[]
  chosenId?: number
  onChoose: (pricingId: number) => void
}) {
  return (
    <div className="market-months" role="group" aria-label="Choose a month">
      {months.map((m) => {
        const [name, year] = m.label.split(' ')
        const mark = m.state === 'NONE' ? null : marks[m.state]
        const on = m.pricingId === chosenId
        return (
          <button
            key={m.pricingId}
            className={`market-month ${on ? 'on' : ''}`}
            aria-pressed={on}
            aria-label={mark ? `${m.label}, ${mark.text}` : m.label}
            onClick={() => onChoose(m.pricingId)}
          >
            <strong>{name.slice(0, 3)}</strong>
            <small>{year}</small>
            {mark ? <mark.icon size={13} className="market-month-mark" aria-hidden /> : null}
          </button>
        )
      })}
    </div>
  )
}
