import { Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '../../../components/Badge'
import { formatDate } from '../../../lib/format'
import type { Material } from '../api/materialsApi'
import { kindIcon, langLabel } from '../materials/materialLook'

/** One material in a topic. Click the title to read it. */
export function MaterialRow({
  material,
  onOpen,
  buttons,
}: {
  material: Material
  onOpen: () => void
  buttons?: ReactNode
}) {
  const Icon = kindIcon[material.kind]
  const words = { FILE: material.fileName, NOTE: 'Note', LINK: 'Web link', VIDEO: 'Recording' }
  return (
    <div className="material">
      <button className="material-open" onClick={onOpen}>
        <span className="material-icon">
          <Icon size={17} />
        </span>
        <span className="task-text">
          <strong>{material.title}</strong>
          <small>
            {words[material.kind]} · {langLabel(material.language)} · {formatDate(material.uploadedAt)}
          </small>
        </span>
      </button>
      <span className="material-side">
        <AiReading material={material} />
        <Badge value={material.status} />
        {buttons}
      </span>
    </div>
  )
}

/** Tells the lecturer if the AI can use this material for answers and questions. A link or a recording has no text. */
function AiReading({ material }: { material: Material }) {
  if (material.kind === 'LINK' || material.kind === 'VIDEO') return null
  if (material.textStatus === 'INDEXED')
    return (
      <span className="badge badge-violet" title="The AI can use this material">
        <Sparkles size={11} /> AI can use it
      </span>
    )
  const words = {
    PENDING: 'AI is reading it…',
    NO_TEXT: 'No text for the AI',
    FAILED: 'AI could not read it',
  }
  return <span className="muted small">{words[material.textStatus]}</span>
}
