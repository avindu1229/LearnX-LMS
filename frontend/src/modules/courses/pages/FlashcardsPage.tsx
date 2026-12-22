import { ArrowLeft, ArrowRight, BrainCircuit, Layers, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Modal } from '../../../components/Modal'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  SelectField,
  TextArea,
  TextField,
} from '../../../components/ui'
import { Stagger, StaggerItem } from '../../../components/motion'
import { celebrate, notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi, LANGS, type FlashcardSet, type FlashcardSetDetail, type Lang } from '../api'
import { langLabel } from '../components/MaterialViewer'

/**
 * Students: their own flashcards plus the sets lecturers shared, with spaced review.
 * Lecturers: AI drafts they review, edit and publish to the class.
 */
export function FlashcardsPage() {
  const user = useCurrentUser()
  const lecturer = user.role === 'lecturer'
  const [params, setParams] = useSearchParams()
  const courses = useApi(coursesApi.mine, [])
  const [courseId, setCourseId] = useState(0)
  const cid = courseId || courses.data?.[0]?.id || 0
  const sets = useApi(() => (cid ? coursesApi.flashcardSets(cid) : Promise.resolve([])), [cid])
  const [creating, setCreating] = useState(false)
  const openId = params.get('set') ? Number(params.get('set')) : null

  return (
    <>
      <PageHeader
        title={lecturer ? 'AI flashcards' : 'Flashcards'}
        subtitle={
          lecturer
            ? 'Generate flashcards with AI, review and edit them, then publish them to your students.'
            : 'Smart revision cards. Cards you find hard come back sooner.'
        }
        actions={
          cid ? (
            <Button variant="ai" onClick={() => setCreating(true)}>
              <Plus size={16} /> New set
            </Button>
          ) : null
        }
      />
      <div className="row" style={{ marginBottom: '1rem' }}>
        <SelectField label="Course" value={cid} onChange={(e) => setCourseId(Number(e.target.value))}>
          {(courses.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </SelectField>
      </div>
      <Loader state={sets}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState title="No flashcards yet" icon={Layers}>
                {cid ? 'Create a set with AI or by hand.' : 'Join a course first.'}
              </EmptyState>
            </Card>
          ) : (
            <Stagger className="grid-3">
              {list.map((s) => (
                <StaggerItem key={s.id}>
                  <button
                    className="course-card link-btn"
                    style={{ width: '100%' }}
                    onClick={() => setParams({ set: String(s.id) })}
                  >
                    <div
                      className="course-banner"
                      style={{
                        background: s.source === 'AI' ? 'linear-gradient(135deg,#7c3aed,#2f54eb)' : undefined,
                      }}
                    />
                    <div className="row-between">
                      <span className="badge badge-blue">{s.topicName}</span>
                      {s.status !== 'PUBLISHED' ? (
                        <Badge value={s.status} />
                      ) : s.source === 'AI' ? (
                        <span className="badge badge-violet">AI</span>
                      ) : null}
                    </div>
                    <h3>{s.title}</h3>
                    <div className="meta">
                      <span>
                        <Layers size={14} />
                        {s.cardCount} cards
                      </span>
                      <span>{langLabel(s.language)}</span>
                      <span>{s.isMine ? 'Mine' : `By ${s.owner.fullName}`}</span>
                    </div>
                    {!lecturer ? (
                      <span className={`badge ${s.dueCount > 0 ? 'badge-amber' : 'badge-green'}`}>
                        {s.dueCount > 0 ? `${s.dueCount} to review` : 'All reviewed'}
                      </span>
                    ) : null}
                  </button>
                </StaggerItem>
              ))}
            </Stagger>
          )
        }
      </Loader>
      <Modal open={creating} title="New flashcard set" onClose={() => setCreating(false)} wide>
        {creating ? (
          <NewSetForm
            courseId={cid}
            onCreated={(s) => {
              setCreating(false)
              sets.reload()
              setParams({ set: String(s.id) })
            }}
          />
        ) : null}
      </Modal>
      <Modal
        open={openId !== null}
        title="Flashcards"
        onClose={() => {
          setParams({})
          sets.reload()
        }}
        wide
      >
        {openId ? <SetView id={openId} lecturer={lecturer} onChanged={sets.reload} /> : null}
      </Modal>
    </>
  )
}

function NewSetForm({ courseId, onCreated }: { courseId: number; onCreated: (s: FlashcardSet) => void }) {
  const topics = useApi(() => coursesApi.topics(courseId), [courseId])
  const [topicId, setTopicId] = useState(0)
  const tid = topicId || topics.data?.[0]?.id || 0
  const [language, setLanguage] = useState<Lang>('EN')
  const [count, setCount] = useState(8)
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const generate = async () => {
    setBusy(true)
    try {
      onCreated(
        await coursesApi.generateFlashcards({
          courseId,
          topicId: tid,
          count,
          language,
          title: title || undefined,
        }),
      )
      notify.success('Flashcards ready.')
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const manual = async () => {
    setBusy(true)
    try {
      onCreated(
        await coursesApi.createFlashcards({
          courseId,
          topicId: tid,
          title: title || 'My flashcards',
          language,
          cards: [{ front: 'Question', back: 'Answer' }],
        }),
      )
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form">
      <div className="form-row">
        <SelectField label="Topic" value={tid} onChange={(e) => setTopicId(Number(e.target.value))}>
          {(topics.data ?? []).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Language" value={language} onChange={(e) => setLanguage(e.target.value as Lang)}>
          {LANGS.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Cards (AI)"
          name="count"
          type="number"
          min={5}
          max={20}
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
        />
      </div>
      <TextField
        label="Title (optional)"
        name="title"
        maxLength={150}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <div className="form-actions">
        <Button variant="secondary" disabled={!tid} loading={busy} onClick={manual}>
          Write my own
        </Button>
        <Button variant="ai" disabled={!tid} loading={busy} onClick={generate}>
          <Sparkles size={16} /> Generate with AI
        </Button>
      </div>
    </div>
  )
}

function SetView({ id, lecturer, onChanged }: { id: number; lecturer: boolean; onChanged: () => void }) {
  const state = useApi(() => coursesApi.flashcardSet(id), [id])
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
              <span className="row">
                {set.isMine ? (
                  <Button variant="secondary" className="btn-sm" onClick={() => setEditing(true)}>
                    Edit cards
                  </Button>
                ) : null}
                {lecturer && set.isMine && set.status !== 'PUBLISHED' ? (
                  <Button
                    className="btn-sm"
                    onClick={async () => {
                      try {
                        await coursesApi.publishFlashcards(set.id)
                        notify.success('Published. Students were notified.')
                        state.reload()
                        onChanged()
                      } catch (e) {
                        notify.error(errorMessage(e))
                      }
                    }}
                  >
                    Approve & publish
                  </Button>
                ) : null}
                {set.isMine ? (
                  <button
                    className="icon-btn"
                    aria-label="Delete set"
                    onClick={async () => {
                      if (!window.confirm('Delete this set?')) return
                      await coursesApi.deleteFlashcards(set.id)
                      onChanged()
                      window.history.back()
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                ) : null}
              </span>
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

function StudyMode({ set }: { set: FlashcardSetDetail }) {
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [reviewed, setReviewed] = useState(0)
  const card = set.cards[i]
  if (!card) return <EmptyState title="This set has no cards" icon={BrainCircuit} />
  const rate = async (rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY') => {
    try {
      await coursesApi.review(set.id, card.id, rating)
      const n = reviewed + 1
      setReviewed(n)
      if (n === set.cards.length) {
        celebrate()
        notify.success('Set reviewed! Great work.')
      }
      setFlipped(false)
      setI((i + 1) % set.cards.length)
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <div className="stack">
      <div className="row-between small muted">
        <span>
          Card {i + 1} of {set.cards.length}
        </span>
        <span>{reviewed} reviewed this session</span>
      </div>
      <div
        className={`flashcard ${flipped ? 'flipped' : ''}`}
        onClick={() => setFlipped(!flipped)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') setFlipped(!flipped)
        }}
      >
        <div className="flashcard-inner">
          <div className="flashcard-face">{card.front}</div>
          <div className="flashcard-face flashcard-back">{card.back}</div>
        </div>
      </div>
      <p className="muted small" style={{ textAlign: 'center', margin: 0 }}>
        Click the card to flip it.
      </p>
      {flipped ? (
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
      ) : (
        <div className="row" style={{ justifyContent: 'center' }}>
          <Button
            variant="secondary"
            onClick={() => {
              setFlipped(false)
              setI((i - 1 + set.cards.length) % set.cards.length)
            }}
          >
            <ArrowLeft size={16} /> Previous
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setFlipped(false)
              setI((i + 1) % set.cards.length)
            }}
          >
            Next <ArrowRight size={16} />
          </Button>
        </div>
      )}
    </div>
  )
}

function EditCards({ set, onSaved }: { set: FlashcardSetDetail; onSaved: (s: FlashcardSetDetail) => void }) {
  const [title, setTitle] = useState(set.title)
  const [cards, setCards] = useState(
    set.cards.map((c) => ({ id: c.id as number | undefined, front: c.front, back: c.back })),
  )
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true)
    try {
      onSaved(
        await coursesApi.updateFlashcards(set.id, {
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
        <div key={i} className="form-row" style={{ alignItems: 'end' }}>
          <TextArea
            label={`Card ${i + 1} front`}
            rows={2}
            maxLength={300}
            value={c.front}
            onChange={(e) => setCards(cards.map((x, j) => (j === i ? { ...x, front: e.target.value } : x)))}
          />
          <TextArea
            label="Back"
            rows={2}
            maxLength={1000}
            value={c.back}
            onChange={(e) => setCards(cards.map((x, j) => (j === i ? { ...x, back: e.target.value } : x)))}
          />
          <button
            className="icon-btn"
            aria-label="Remove card"
            onClick={() => setCards(cards.filter((_, j) => j !== i))}
          >
            <Trash2 size={15} />
          </button>
        </div>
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
