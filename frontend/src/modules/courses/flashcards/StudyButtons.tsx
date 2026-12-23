import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import type { FlashcardSetDetail } from '../api/flashcardsApi'

/** How well did you know it? Easy cards come back later. */
export function RatingButtons({
  rate,
}: {
  rate: (rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY') => Promise<void>
}) {
  return (
    <div className="row" style={{ justifyContent: 'center' }}>
      <Button variant="danger" onClick={() => rate('AGAIN')}>
        Again
      </Button>
      <Button variant="secondary" onClick={() => rate('HARD')}>
        Hard
      </Button>
      <Button onClick={() => rate('GOOD')}>Good</Button>
      <Button variant="ai" onClick={() => rate('EASY')}>
        Easy
      </Button>
    </div>
  )
}

/** What MoveButtons needs. */
type MoveButtonsProps = {
  setFlipped: Dispatch<SetStateAction<boolean>>
  setI: Dispatch<SetStateAction<number>>
  index: number
  set: FlashcardSetDetail
}

/** Go to the previous or the next card. */
export function MoveButtons({ setFlipped, setI, index, set }: MoveButtonsProps) {
  return (
    <div className="row" style={{ justifyContent: 'center' }}>
      <Button
        variant="secondary"
        onClick={() => {
          setFlipped(false)
          setI((index - 1 + set.cards.length) % set.cards.length)
        }}
      >
        <ArrowLeft size={16} /> Previous
      </Button>
      <Button
        variant="secondary"
        onClick={() => {
          setFlipped(false)
          setI((index + 1) % set.cards.length)
        }}
      >
        Next <ArrowRight size={16} />
      </Button>
    </div>
  )
}
