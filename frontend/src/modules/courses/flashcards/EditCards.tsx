import { Plus, Trash2 } from 'lucide-react'
import { type Dispatch, type SetStateAction, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextArea, TextField } from '../../../components/FormFields'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { flashcardsApi, type FlashcardSetDetail } from '../api/flashcardsApi'

/** Change, add or remove cards. */
export function EditCards({
  set,
  onSaved,
}: {
  set: FlashcardSetDetail
  onSaved: (s: FlashcardSetDetail) => void
}) {
  const [title, setTitle] = useState(set.title)
  const [cards, setCards] = useState(
    set.cards.map((c) => ({ id: c.id as number | undefined, front: c.front, back: c.back })),
  )
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true)
    try {
      onSaved(
        await flashcardsApi.updateFlashcards(set.id, {
          title,
          language: set.language,
          cards: cards.filter((c) => c.front.trim() && c.back.trim()),
        }),
      )
      notify.success('Cards saved.')
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      <TextField label="Title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} />
      {cards.map((c, i) => (
        <CardInputs key={i} index={i} card={c} setCards={setCards} cards={cards} />
      ))}
      <div className="form-actions">
        <Button
          variant="secondary"
          onClick={() => setCards([...cards, { id: undefined, front: '', back: '' }])}
        >
          <Plus size={15} /> Add card
        </Button>
        <Button loading={busy} onClick={save}>
          Save cards
        </Button>
      </div>
    </div>
  )
}

/** What CardInputs needs. */
type CardInputsProps = {
  index: number
  card: { id: number | undefined; front: string; back: string }
  setCards: Dispatch<SetStateAction<{ id: number | undefined; front: string; back: string }[]>>
  cards: { id: number | undefined; front: string; back: string }[]
}

/** The front and the back of one card. */
function CardInputs({ index, card, setCards, cards }: CardInputsProps) {
  return (
    <div className="form-row" style={{ alignItems: 'end' }}>
      <TextArea
        label={`Card ${index + 1} front`}
        rows={2}
        maxLength={300}
        value={card.front}
        onChange={(e) => setCards(cards.map((x, j) => (j === index ? { ...x, front: e.target.value } : x)))}
      />
      <TextArea
        label="Back"
        rows={2}
        maxLength={1000}
        value={card.back}
        onChange={(e) => setCards(cards.map((x, j) => (j === index ? { ...x, back: e.target.value } : x)))}
      />
      <button
        className="icon-btn"
        aria-label="Remove card"
        onClick={() => setCards(cards.filter((_, j) => j !== index))}
      >
        <Trash2 size={15} />
      </button>
    </div>
  )
}
