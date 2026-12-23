import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { flashcardsApi, type FlashcardSet } from '../api/flashcardsApi'
import type { Lang } from '../api/sharedTypes'
import { NewSetOptions } from './NewSetOptions'

/** Let the AI write a set, or start an empty one. */
export function NewSetForm({
  courseId,
  onCreated,
}: {
  courseId: number
  onCreated: (s: FlashcardSet) => void
}) {
  const topics = useApi(
    async () => (await coursesApi.topics(courseId)).filter((topic) => topic.isOpen),
    [courseId],
  )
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
        await flashcardsApi.generateFlashcards({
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
        await flashcardsApi.createFlashcards({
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
      <NewSetOptions
        topicId={tid}
        setTopicId={setTopicId}
        topics={topics}
        language={language}
        setLanguage={setLanguage}
        count={count}
        setCount={setCount}
      />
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
