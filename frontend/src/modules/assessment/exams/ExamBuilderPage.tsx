import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { Alert } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { Tabs } from '../../../components/Tabs'
import { humanize } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { useApi } from '../../../lib/useApi'
import { examsApi } from '../api/examsApi'
import { ExamForm } from './ExamForm'
import { IntegrityTab } from './IntegrityTab'
import { QuestionsTab } from './QuestionsTab'
import { ResultsTab } from './ResultsTab'
import { ScheduleTab } from './ScheduleTab'

/** The tabs of the exam page. */
type Tab = 'details' | 'questions' | 'schedule' | 'results' | 'integrity'

/** Lecturer: one exam. Details → Questions → Schedule, then Results and Integrity after students sit it. */
export function ExamBuilderPage() {
  const id = Number(useParams().examId)
  const state = useApi(() => examsApi.exam(id), [id])
  const [tab, setTab] = useState<Tab>('details')
  return (
    <Loader state={state}>
      {({ exam, questions }) => (
        <>
          <PageHeader
            title={exam.title}
            subtitle={
              <>
                {exam.courseTitle} · {humanize(exam.examType)} · {exam.durationMinutes} min ·{' '}
                <Badge value={exam.phase ?? exam.status} />
              </>
            }
            actions={
              <Link className="btn btn-secondary" to="/lecturer/exams">
                All exams
              </Link>
            }
          />
          {exam.status === 'CANCELLED' ? <Alert kind="warning">Cancelled: {exam.cancelReason}</Alert> : null}
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'details', label: 'Details' },
              { value: 'questions', label: `Questions (${exam.questionCount})` },
              { value: 'schedule', label: 'Schedule' },
              { value: 'results', label: 'Results' },
              { value: 'integrity', label: 'Integrity' },
            ]}
          />
          <div className="mt">
            {tab === 'details' ? (
              <Card>
                {exam.status !== 'DRAFT' ? (
                  <Alert kind="info">
                    A scheduled exam cannot be changed. Unschedule it first (only before it starts).
                  </Alert>
                ) : null}
                <ExamForm
                  initial={exam}
                  label="Save details"
                  disabled={exam.status !== 'DRAFT'}
                  onSubmit={async (v) => {
                    await examsApi.updateExam(id, v)
                    notify.success('Saved')
                    state.reload()
                  }}
                />
              </Card>
            ) : null}
            {tab === 'questions' ? (
              <QuestionsTab exam={exam} questions={questions} onChange={state.reload} />
            ) : null}
            {tab === 'schedule' ? <ScheduleTab exam={exam} onChange={state.reload} /> : null}
            {tab === 'results' ? <ResultsTab exam={exam} /> : null}
            {tab === 'integrity' ? <IntegrityTab examId={id} /> : null}
          </div>
        </>
      )}
    </Loader>
  )
}
