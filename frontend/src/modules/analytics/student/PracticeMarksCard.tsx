import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '../../../components/Card'
import type { Mark } from '../api/marksApi'
import { MarkNumbers } from './MarkNumbers'
import { MarksChart } from './MarksChart'

/** More bars than this are too thin to read in a small card. */
const MAX_BARS = 8

/** What PracticeMarksCard needs. `empty` is shown when there are no marks yet. */
type PracticeMarksCardProps = { title: string; icon: LucideIcon; marks: Mark[]; empty: ReactNode }

/** One small card for one kind of self-study: practice, question bank or challenges. */
export function PracticeMarksCard({ title, icon, marks, empty }: PracticeMarksCardProps) {
  return (
    <Card title={title} icon={icon}>
      {marks.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <>
          <MarkNumbers marks={marks} />
          <MarksChart marks={marks.slice(-MAX_BARS)} height={190} />
        </>
      )}
    </Card>
  )
}
