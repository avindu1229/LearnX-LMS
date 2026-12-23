import { plural } from '../../../lib/format'
import type { Material } from '../api/materialsApi'

/** How far a topic is: students can learn it, it has only drafts, or it is empty. */
export type TopicStatus = { state: 'ready' | 'draft' | 'empty'; text: string; drafts: number }

/** Looks at the materials of one topic and says in words how far it is. */
export function topicStatus(materials: Material[]): TopicStatus {
  const published = materials.filter((m) => m.status === 'PUBLISHED').length
  const drafts = materials.filter((m) => m.status === 'DRAFT').length
  if (published + drafts === 0) return { state: 'empty', text: 'No materials yet', drafts }
  if (published === 0) return { state: 'draft', text: `Only ${plural(drafts, 'draft')}`, drafts }
  const extra = drafts > 0 ? ` · ${plural(drafts, 'draft')}` : ''
  return { state: 'ready', text: `${published} published${extra}`, drafts }
}
