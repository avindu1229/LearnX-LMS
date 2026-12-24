import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { AiText } from '../../../components/AiText'
import { Button } from '../../../components/Button'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import type { Lang } from '../api/sharedTypes'
import { tutorApi } from '../api/tutorApi'
import { type Choice, Choices } from '../shared/Choices'
import { LanguageChoices } from '../shared/LanguageChoices'

/** How long the summary can be. */
type Length = 'SHORT' | 'MEDIUM' | 'DETAILED'
const lengths: Choice<Length>[] = [
  { value: 'SHORT', label: 'Short' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'DETAILED', label: 'Detailed' },
]

/** "Summarise with AI" for one topic or one material. The server keeps each summary, so it is fast next time. */
export function SummaryBox({
  courseId,
  materialId,
  topicId,
  defaultLang,
}: {
  courseId: number
  materialId?: number
  topicId?: number
  defaultLang: Lang
}) {
  const [length, setLength] = useState<Length>('SHORT')
  const [language, setLanguage] = useState<Lang>(defaultLang)
  const [busy, setBusy] = useState(false)
  const [summary, setSummary] = useState<string | null>(null)
  const run = async () => {
    setBusy(true)
    try {
      setSummary((await tutorApi.summary({ courseId, materialId, topicId, length, language })).summary)
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="card card-ai stack">
      <div className="row-between">
        <strong className="row">
          <Sparkles size={16} color="var(--ai)" />
          {topicId ? 'Need a quick reminder first?' : 'AI summary'}
        </strong>
        <Button variant="ai" loading={busy} onClick={run}>
          Summarise {topicId ? 'this topic' : 'it for me'}
        </Button>
      </div>
      <div className="study-options">
        <Choices label="Length" value={length} options={lengths} onChange={setLength} />
        <LanguageChoices value={language} onChange={setLanguage} />
      </div>
      {summary ? <AiText text={summary} /> : null}
    </section>
  )
}
