import { CheckCircle2, ExternalLink, FileText } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { Modal } from '../../../components/Modal'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { type Material, materialsApi } from '../api/materialsApi'
import { fileSize } from '../shared/courseLook'
import { langLabel } from './materialLook'
import { SummaryBox } from './SummaryBox'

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
  const state = useApi(() => (id ? materialsApi.material(id) : Promise.resolve(null)), [id])
  const m = state.data
  return (
    <Modal open={id !== null} title={m?.title ?? 'Material'} onClose={onClose} wide>
      <Loader state={state}>
        {(mat) => (mat ? <MaterialBody m={mat} student={student} onCompleted={onCompleted} /> : null)}
      </Loader>
    </Modal>
  )
}

/** What is inside the window: details, file or note, and the AI summary. */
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
        <a className="btn btn-primary" href={materialsApi.downloadUrl(m.id)} target="_blank" rel="noreferrer">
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
                await materialsApi.completeMaterial(m.id)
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
