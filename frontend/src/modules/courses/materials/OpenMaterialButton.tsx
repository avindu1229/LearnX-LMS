import { ExternalLink, FileText, Video } from 'lucide-react'
import { type Material, materialsApi } from '../api/materialsApi'

/** The button that opens a file, a web link or a recording in a new tab. A note needs no button. */
export function OpenMaterialButton({ m }: { m: Material }) {
  if (m.kind === 'NOTE') return null
  const look = {
    FILE: { Icon: FileText, text: 'Open file' },
    LINK: { Icon: ExternalLink, text: 'Open link' },
    VIDEO: { Icon: Video, text: 'Watch recording' },
  }[m.kind]
  const address = m.kind === 'FILE' ? materialsApi.downloadUrl(m.id) : (m.url ?? '')
  return (
    <a className="btn btn-primary" href={address} target="_blank" rel="noreferrer noopener">
      <look.Icon size={16} /> {look.text}
    </a>
  )
}
