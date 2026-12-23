import { Sparkles } from 'lucide-react'
import { type Dispatch, type SetStateAction, useState } from 'react'
import { AiText } from '../../../components/AiText'
import { Button } from '../../../components/Button'
import { SelectField } from '../../../components/FormFields'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Lang, LANGS } from '../api/sharedTypes'
import { tutorApi } from '../api/tutorApi'

/** "Summarise with AI" (violet = AI). Cached on the server per material, length and language. */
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
  const [length, setLength] = useState<'SHORT' | 'MEDIUM' | 'DETAILED'>('SHORT')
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
    <section className="card card-ai" style={{ boxShadow: 'none' }}>
      <div className="row-between">
        <strong className="row" style={{ gap: '0.4rem' }}>
          <Sparkles size={16} color="var(--ai)" /> AI summary
        </strong>
        <SummaryOptions
          length={length}
          setLength={setLength}
          language={language}
          setLanguage={setLanguage}
          busy={busy}
          run={run}
        />
      </div>
      {summary ? (
        <div className="mt">
          <AiText text={summary} />
        </div>
      ) : null}
    </section>
  )
}

/** What SummaryOptions needs. */
type SummaryOptionsProps = {
  length: 'SHORT' | 'MEDIUM' | 'DETAILED'
  setLength: Dispatch<SetStateAction<'SHORT' | 'MEDIUM' | 'DETAILED'>>
  language: Lang
  setLanguage: Dispatch<SetStateAction<Lang>>
  busy: boolean
  run: () => Promise<void>
}

/** Choose how long the summary is, and the language. */
function SummaryOptions({ length, setLength, language, setLanguage, busy, run }: SummaryOptionsProps) {
  return (
    <div className="row">
      <SelectField label="Length" value={length} onChange={(e) => setLength(e.target.value as typeof length)}>
        <option value="SHORT">Short</option>
        <option value="MEDIUM">Medium</option>
        <option value="DETAILED">Detailed</option>
      </SelectField>
      <SelectField label="Language" value={language} onChange={(e) => setLanguage(e.target.value as Lang)}>
        {LANGS.map((l) => (
          <option key={l.value} value={l.value}>
            {l.label}
          </option>
        ))}
      </SelectField>
      <Button variant="ai" loading={busy} onClick={run}>
        Summarise
      </Button>
    </div>
  )
}
