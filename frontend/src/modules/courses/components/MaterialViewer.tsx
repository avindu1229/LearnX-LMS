import { CheckCircle2, ExternalLink, FileText, Link2, NotebookText, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { AiText, Modal } from '../../../components/Modal'
import { Badge, Button, Loader, SelectField } from '../../../components/ui'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi, fileSize, LANGS, type Lang, type Material } from '../api'

export const kindIcon = { FILE: FileText, NOTE: NotebookText, LINK: Link2 }
export const langLabel = (l: string) => LANGS.find((x) => x.value === l)?.label ?? l

/** A note's text, or a link/file to open. Students can mark it done and ask the AI for a summary. */
export function MaterialViewer({
  id,
  onClose,
  student,
  onCompleted,
}: {
  id: number | null
  onClose: () => void
  student: boolean
  onCompleted?: () => void
}) {
  const state = useApi(() => (id ? coursesApi.material(id) : Promise.resolve(null)), [id])
  const m = state.data
  return (
    <Modal open={id !== null} title={m?.title ?? 'Material'} onClose={onClose} wide>
      <Loader state={state}>
        {(mat) => (mat ? <MaterialBody m={mat} student={student} onCompleted={onCompleted} /> : null)}
      </Loader>
    </Modal>
  )
}

function MaterialBody({
  m,
  student,
  onCompleted,
}: {
  m: Material
  student: boolean
  onCompleted?: () => void
}) {
  const [done, setDone] = useState(!!m.isCompleted)
  return (
    <div className="stack">
      <div className="row">
        <Badge value="INFO" label={m.topicName} />
        <span className="badge badge-blue">{langLabel(m.language)}</span>
        {m.fileName ? (
          <span className="muted small">
            {m.fileName} · {fileSize(m.fileSize)}
          </span>
        ) : null}
      </div>
      {m.description ? <p className="muted">{m.description}</p> : null}
      {m.kind === 'NOTE' ? (
        <div className="card pre-wrap" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
          {m.noteText}
        </div>
      ) : null}
      {m.kind === 'FILE' ? (
        <a className="btn btn-primary" href={coursesApi.downloadUrl(m.id)} target="_blank" rel="noreferrer">
          <FileText size={16} /> Open file
        </a>
      ) : null}
      {m.kind === 'LINK' && m.url ? (
        <a className="btn btn-primary" href={m.url} target="_blank" rel="noreferrer noopener">
          <ExternalLink size={16} /> Open link
        </a>
      ) : null}
      {student ? (
        <div className="row">
          <Button
            variant={done ? 'secondary' : 'primary'}
            disabled={done}
            onClick={async () => {
              try {
                await coursesApi.completeMaterial(m.id)
                setDone(true)
                notify.success('Marked as done. +5 XP')
                onCompleted?.()
              } catch (e) {
                notify.error(errorMessage(e))
              }
            }}
          >
            <CheckCircle2 size={16} /> {done ? 'Done' : 'Mark as done'}
          </Button>
        </div>
      ) : null}
      {m.textStatus === 'INDEXED' ? (
        <SummaryBox courseId={m.courseId} materialId={m.id} defaultLang={m.language} />
      ) : null}
    </div>
  )
}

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
      setSummary((await coursesApi.summary({ courseId, materialId, topicId, length, language })).summary)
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
        <div className="row">
          <SelectField
            label="Length"
            value={length}
            onChange={(e) => setLength(e.target.value as typeof length)}
          >
            <option value="SHORT">Short</option>
            <option value="MEDIUM">Medium</option>
            <option value="DETAILED">Detailed</option>
          </SelectField>
          <SelectField
            label="Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as Lang)}
          >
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
      </div>
      {summary ? (
        <div className="mt">
          <AiText text={summary} />
        </div>
      ) : null}
    </section>
  )
}
