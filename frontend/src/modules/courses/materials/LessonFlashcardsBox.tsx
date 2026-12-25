import { Layers } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import type { Material } from '../api/materialsApi'
import { flashcardsApi } from '../api/flashcardsApi'
import type { Lang } from '../api/sharedTypes'
import { LanguageChoices } from '../shared/LanguageChoices'

/** How many cards the AI writes from one lesson. */
const CARD_COUNT = 8

/**
 * "Flashcards from this lesson": the AI reads only this one tute or paper and writes cards.
 * A student gets a private set. A lecturer gets a draft set to check and publish.
 */
export function LessonFlashcardsBox({ m }: { m: Material }) {
  const role = useCurrentUser().role
  const lecturer = role === 'lecturer'
  const navigate = useNavigate()
  const [language, setLanguage] = useState<Lang>(m.language)
  const [busy, setBusy] = useState(false)
  // An admin only looks at lessons, and cannot make flashcards.
  if (role === 'admin') return null

  // Ask the AI for the cards, then open the new set on the flashcards page.
  const make = async () => {
    setBusy(true)
    try {
      const set = await flashcardsApi.generateFlashcards({
        courseId: m.courseId,
        topicId: m.topicId,
        materialId: m.id,
        count: CARD_COUNT,
        language,
        title: `${m.title}: flashcards`,
      })
      notify.success('Flashcards ready.')
      const page = lecturer ? '/lecturer/flashcards' : '/flashcards'
      navigate(`${page}?course=${m.courseId}&set=${set.id}`)
    } catch (e) {
      notify.error(errorMessage(e))
      setBusy(false)
    }
  }

  return (
    <section className="card card-ai stack">
      <div className="row-between">
        <strong className="row">
          <Layers size={16} color="var(--ai)" />
          Flashcards from this lesson
        </strong>
        <Button variant="ai" loading={busy} onClick={make}>
          Make flashcards
        </Button>
      </div>
      <p className="muted small">
        The AI reads only this lesson and writes {CARD_COUNT} cards.
        {lecturer ? ' You check them before students see them.' : ' Only you see them.'}
      </p>
      <LanguageChoices value={language} onChange={setLanguage} />
    </section>
  )
}
