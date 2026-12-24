import { Atom, BookOpen, Calculator, Cpu, Languages, type LucideIcon } from 'lucide-react'

/** The colours of the course covers. Change them in styles/theme.css. */
export const courseColors = [
  'var(--cover-1)',
  'var(--cover-2)',
  'var(--cover-3)',
  'var(--cover-4)',
  'var(--cover-5)',
]

/** Every course always gets the same colour. */
export const courseColor = (id: number) => courseColors[id % courseColors.length]

/** The drawings we have for a cover. See coverArt.tsx. */
export type CoverArtName = 'orbits' | 'graph' | 'circuit' | 'speech' | 'waves'

/** Which words in a subject name give which icon and drawing. Add a line here for a new subject. */
const subjectLooks: { words: string[]; icon: LucideIcon; art: CoverArtName }[] = [
  { words: ['science', 'physics', 'chemistry', 'biology'], icon: Atom, art: 'orbits' },
  { words: ['math', 'statistics', 'account'], icon: Calculator, art: 'graph' },
  { words: ['ict', 'computer', 'programming', 'technology'], icon: Cpu, art: 'circuit' },
  { words: ['english', 'sinhala', 'tamil', 'language'], icon: Languages, art: 'speech' },
]

/** The icon and the drawing for a subject. A subject we do not know gets a book and waves. */
export function subjectLook(subject: string) {
  const name = subject.toLowerCase()
  return (
    subjectLooks.find((look) => look.words.some((word) => name.includes(word))) ?? {
      icon: BookOpen,
      art: 'waves' as CoverArtName,
    }
  )
}

/** A file size in words. Example: "2.4 MB". */
export const fileSize = (b?: number | null) =>
  b == null
    ? ''
    : b > 1_048_576
      ? `${(b / 1_048_576).toFixed(1)} MB`
      : `${Math.max(1, Math.round(b / 1024))} KB`
