import type { Flashcard } from '../api/flashcardsApi'

/** All cards of a set with the front and the back next to each other, so a lecturer can check them fast. */
export function CardPairs({ cards }: { cards: Flashcard[] }) {
  return (
    <div className="card-pairs">
      {cards.map((card, i) => (
        <article key={card.id} className="card-pair">
          <span className="topic-number">{i + 1}</span>
          <strong>{card.front}</strong>
          <p>{card.back}</p>
        </article>
      ))}
    </div>
  )
}
