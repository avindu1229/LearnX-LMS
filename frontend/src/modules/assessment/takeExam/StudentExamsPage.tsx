import { ClipboardList } from 'lucide-react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { type StudentExam, takeExamApi } from '../api/takeExamApi'
import { ExamCard } from './ExamCard'

/** Student: open, upcoming and past exams of their courses. */
export function StudentExamsPage() {
  const state = useApi(() => takeExamApi.studentExams(), [])
  return (
    <>
      <PageHeader
        title="My exams"
        subtitle="Exams from your courses. The timer starts when you press Start, and your answers save automatically."
      />
      <Loader state={state}>
        {(exams) => {
          if (exams.length === 0)
            return (
              <Card>
                <EmptyState title="No exams yet" icon={ClipboardList}>
                  When your lecturer schedules an exam, it appears here and you get a notification.
                </EmptyState>
              </Card>
            )
          const groups: [string, StudentExam[]][] = [
            ['Open now', exams.filter((e) => e.phase === 'OPEN' && e.status === 'SCHEDULED')],
            ['Upcoming', exams.filter((e) => e.phase === 'UPCOMING' && e.status === 'SCHEDULED')],
            ['Finished', exams.filter((e) => e.phase === 'CLOSED' || (e.phase === 'OPEN' && !e.canStart))],
            ['Cancelled', exams.filter((e) => e.status === 'CANCELLED')],
          ]
          return (
            <div className="stack">
              {groups
                .filter(([, l]) => l.length)
                .map(([title, list]) => (
                  <Card key={title} title={title}>
                    <Stagger className="grid-3">
                      {list.map((e) => (
                        <StaggerItem key={e.id}>
                          <ExamCard e={e} />
                        </StaggerItem>
                      ))}
                    </Stagger>
                  </Card>
                ))}
            </div>
          )
        }}
      </Loader>
    </>
  )
}
