import { useState } from 'react'
import { celebrate, notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Flashcard, flashcardsApi } from '../api/flashcardsApi'

/** A card to study, and the set it comes from. */
export type StudyCard = { setId: number; card: Flashcard }

/** How well the student knew the card. */
export type Rating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY'

/** Keeps the pile of cards. The first card of the pile is on the screen. */
export function useStudy(cards: StudyCard[]) {
  const [pile, setPile] = useState(cards)
  const [flipped, setFlipped] = useState(false)
  const [busy, setBusy] = useState(false)
  // The ids of the cards that the student forgot at least once.
  const [forgotten, setForgotten] = useState<number[]>([])
  const current = pile.at(0)

  /** Shows the next card. A card that must come back goes to the end of the pile. */
  const next = (comesBack: boolean) => {
    const rest = pile.slice(1)
    setFlipped(false)
    setPile(comesBack && current ? [...rest, current] : rest)
  }

  /** Saves the rating. "Again" shows the card once more before the end. */
  const rate = async (rating: Rating) => {
    if (!current || busy) return
    setBusy(true)
    try {
      await flashcardsApi.review(current.setId, current.card.id, rating)
      const again = rating === 'AGAIN'
      if (again) setForgotten((ids) => [...new Set([...ids, current.card.id])])
      if (!again && pile.length === 1) celebrate()
      next(again)
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return {
    current,
    flipped,
    flip: () => setFlipped(!flipped),
    rate,
    skip: () => next(true),
    known: cards.length - pile.length,
    forgotten: forgotten.length,
  }
}
