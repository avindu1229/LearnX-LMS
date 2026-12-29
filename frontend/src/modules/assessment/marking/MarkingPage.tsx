import { PenLine } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Card } from '../../../components/Card'
import { SelectField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { examsApi } from '../api/examsApi'
import { ResultsTab } from '../exams/ResultsTab'

/** Lecturer: choose an exam that students have sat, then mark, verify and release. */
export function MarkingPage() {
  const exams = useApi(() => examsApi.myExams(), [])
  const [searchParams] = useSearchParams()
  const [examId, setExamId] = useState(0)
  return (
    <>
      <PageHeader
        title="Marking & results"
        subtitle="Objective questions are marked automatically. Mark the written answers, verify, then release results to students."
      />
      <Loader state={exams}>
        {(list) => {
          const started = list.filter(
            (e) =>
              (e.status === 'SCHEDULED' && e.phase !== 'UPCOMING') ||
              e.status === 'CANCELLED' ||
              e.status === 'ARCHIVED',
          )
          // Dashboard actions can request one exam; ordinary visits still open the first available exam.
          const requestedExamId = Number(searchParams.get('examId')) || 0
          const selectedExamId = examId || requestedExamId
          const exam = started.find((e) => e.id === selectedExamId) ?? started[0]
          if (!exam)
            return (
              <Card>
                <EmptyState title="Nothing to mark yet" icon={PenLine}>
                  When students sit a scheduled exam, their attempts appear here.
                </EmptyState>
              </Card>
            )
          return (
            <div className="stack">
              <Card>
                <SelectField label="Exam" value={exam.id} onChange={(e) => setExamId(Number(e.target.value))}>
                  {started.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.title} · {e.courseTitle}
                    </option>
                  ))}
                </SelectField>
              </Card>
              <ResultsTab key={exam.id} exam={exam} />
            </div>
          )
        }}
      </Loader>
    </>
  )
}
