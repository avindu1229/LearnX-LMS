import { CalendarClock, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { PageHeader } from '../../../components/PageHeader'
import { formatDateTime, humanize } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { examsApi } from '../api/examsApi'
import { relTime } from '../shared/examTime'
import { NewExam } from './NewExam'

/** Lecturer: every exam in their courses, with a button to build a new one. */
export function ExamsPage() {
  const list = useApi(() => examsApi.myExams(), [])
  const [creating, setCreating] = useState(false)
  return (
    <>
      <PageHeader
        title="Exams"
        subtitle="Build an exam from approved questions, schedule it, then mark and release results."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus size={16} /> New exam
          </Button>
        }
      />
      <Loader state={list}>
        {(exams) =>
          exams.length === 0 ? (
            <Card>
              <EmptyState title="No exams yet" icon={CalendarClock}>
                Create your first exam. You will add approved questions from the question bank.
              </EmptyState>
            </Card>
          ) : (
            <Card>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Exam</th>
                      <th>Course</th>
                      <th>Status</th>
                      <th>When</th>
                      <th>Questions</th>
                      <th>Marks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exams.map((e) => (
                      <tr key={e.id}>
                        <td>
                          <Link to={`/lecturer/exams/${e.id}`}>
                            <strong>{e.title}</strong>
                          </Link>
                          <div className="small muted">
                            {humanize(e.examType)} · {e.durationMinutes} min
                          </div>
                        </td>
                        <td>{e.courseTitle}</td>
                        <td>
                          <Badge value={e.phase ?? e.status} />
                        </td>
                        <td className="small">
                          {e.startsAt ? (
                            <>
                              {formatDateTime(e.startsAt)}
                              <div className="muted">{relTime(e.startsAt)}</div>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>{e.questionCount}</td>
                        <td>{e.totalMarks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )
        }
      </Loader>
      <Modal open={creating} title="New exam" onClose={() => setCreating(false)}>
        {creating ? <NewExam /> : null}
      </Modal>
    </>
  )
}
