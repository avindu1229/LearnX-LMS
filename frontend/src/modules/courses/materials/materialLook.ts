import { FileText, Link2, NotebookText, Video } from 'lucide-react'
import { LANGS } from '../api/sharedTypes'

/** The icon for each kind of material. */
export const kindIcon = { FILE: FileText, NOTE: NotebookText, LINK: Link2, VIDEO: Video }

/** The language in words. */
export const langLabel = (l: string) => LANGS.find((x) => x.value === l)?.label ?? l
