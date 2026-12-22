import { useState } from 'react'
import { Badge } from '../../../components/Badge'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { flashcardsApi } from '../api/flashcardsApi'
import { EditCards } from './EditCards'
import { SetButtons } from './SetButtons'
import { StudyMode } from './StudyMode'

/** One set: students study it, lecturers check it. */
export function SetView({
  id,
  lecturer,
  onChanged,
}: {
  id: number
  lecturer: boolean
  onChanged: () => void
}) {
  const state = useApi(() => flashcardsApi.flashcardSet(id), [id])
  const [editing, setEditing] = useState(false)
  return (
    <Loader state={state}>
      {(set) =>
        editing || (set.isMine && set.cards.length === 1 && set.cards[0].front === 'Question') ? (
          <EditCards
            set={set}
            onSaved={(s) => {
              state.setData(s)
              setEditing(false)
              onChanged()
            }}
          />
        ) : (
          <div className="stack">
            <div className="row-between">
              <span className="row">
                <strong>{set.title}</strong>
                <Badge value={set.status} />
                {set.source === 'AI' ? <span className="badge badge-violet">AI</span> : null}
              </span>
              <SetButtons
                set={set}
                setEditing={setEditing}
                lecturer={lecturer}
                state={state}
                onChanged={onChanged}
              />
            </div>
            {lecturer ? (
              <div className="list">
                {set.cards.map((c, i) => (
                  <li key={c.id} style={{ display: 'grid' }}>
                    <strong>
                      {i + 1}. {c.front}
                    </strong>
                    <span className="muted">{c.back}</span>
                  </li>
                ))}
              </div>
            ) : (
              <StudyMode set={set} />
            )}
          </div>
        )
      }
    </Loader>
  )
}
