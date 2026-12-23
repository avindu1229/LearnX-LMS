import { CalendarClock, FileQuestion, FileText, type LucideIcon, Video } from 'lucide-react'
import { formatDateTime, plural } from '../../../lib/format'

/** The numbers that a class and a month both have. */
type Inside = { tutes: number; papers: number; recordings: number; nextLiveAt?: string | null }

/** What is inside a class or a month: tutes, papers, recordings and the next live class. Empty parts are pale. */
export function InsideList({ inside }: { inside: Inside }) {
  const lines: { icon: LucideIcon; text: string; has: boolean }[] = [
    { icon: FileText, text: plural(inside.tutes, 'tute'), has: inside.tutes > 0 },
    { icon: FileQuestion, text: plural(inside.papers, 'paper'), has: inside.papers > 0 },
    { icon: Video, text: plural(inside.recordings, 'recording'), has: inside.recordings > 0 },
    {
      icon: CalendarClock,
      text: inside.nextLiveAt ? `Live ${formatDateTime(inside.nextLiveAt)}` : 'No live class planned',
      has: !!inside.nextLiveAt,
    },
  ]
  return (
    <ul className="inside-list">
      {lines.map(({ icon: Icon, text, has }) => (
        <li key={text} className={has ? 'has' : ''}>
          <Icon size={15} /> {text}
        </li>
      ))}
    </ul>
  )
}
