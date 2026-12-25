import { FileText, Link2, NotebookText, Video } from 'lucide-react'
import type { Material } from '../api/materialsApi'
import { LANGS } from '../api/sharedTypes'

/** The icon for each kind of material. */
export const kindIcon = { FILE: FileText, NOTE: NotebookText, LINK: Link2, VIDEO: Video }

/** The language in words. */
export const langLabel = (l: string) => LANGS.find((x) => x.value === l)?.label ?? l

/** What kind of file it is, in a short word: PDF, Video, Link or Note. */
export function fileKind({ kind, fileName }: Material) {
  if (kind === 'FILE') return fileName?.split('.').pop()?.toUpperCase() ?? 'File'
  return { VIDEO: 'Video', LINK: 'Link', NOTE: 'Note' }[kind]
}
