import { Archive, FileQuestionMark, Info, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'
import { type Question, questionsApi } from '../api/questionsApi'
import { useCoursePick } from '../shared/useCoursePick'
import { BankQuestionList } from './BankQuestionList'
import { EditQuestionModal } from './EditQuestionModal'
import { QuestionView } from './QuestionView'
import { type QuestionFilter, QuestionFilters } from './QuestionFilters'
import { useQuestionActions } from './useQuestionActions'

type QuestionCounts = { all: number; approved: number; drafts: number; rejectedArchived: number }

/** Lecturer: all official questions of a course. New and edited questions are DRAFT until approved. */
export function QuestionBankPage() {
  const { courses, cid, picker } = useCoursePick()
  const topics = useApi(() => (cid ? coursesApi.topics(cid) : Promise.resolve([])), [cid])
  const [f, setF] = useState<QuestionFilter>({
    topicId: 0,
    type: '',
    difficulty: '',
    status: '',
    language: '',
    search: '',
    page: 1,
  })
  const list = useApi(
    () =>
      cid
        ? questionsApi.questions(cid, {
            ...f,
            topicId: f.topicId || undefined,
            difficulty: f.difficulty || undefined,
            language: f.language || undefined,
          })
        : Promise.resolve(null),
    [cid, f],
  )
  const counts = useApi<QuestionCounts>(async () => {
    if (!cid) return { all: 0, approved: 0, drafts: 0, rejectedArchived: 0 }
    const [approved, drafts, rejected, archived] = await Promise.all(
      ['APPROVED', 'DRAFT', 'REJECTED', 'ARCHIVED'].map((status) =>
        questionsApi.questions(cid, { status, page: 1 }),
      ),
    )
    return {
      approved: approved.total,
      drafts: drafts.total,
      rejectedArchived: rejected.total + archived.total,
      all: approved.total + drafts.total + rejected.total + archived.total,
    }
  }, [cid])
  const [editing, setEditing] = useState<Question | 'new' | null>(null)
  const [viewing, setViewing] = useState<Question | null>(null)
  const filter = (patch: Partial<QuestionFilter>) => setF({ ...f, ...patch, page: 1 })

  const { act, reject } = useQuestionActions(list, counts.reload)
  const courseName = courses.data?.find((course) => course.id === cid)?.title

  return (
    <>
      <PageHeader
        title="Question Bank"
        subtitle={courseName ? `${courseName} · Reusable course questions` : 'Reusable course questions'}
        actions={
          <>
            <Button disabled={!cid} onClick={() => setEditing('new')}>
              <Plus size={16} /> Add Question
            </Button>
            <Link to="/lecturer/questions/ai" className="btn btn-ai">
              <Sparkles size={16} /> Generate with AI
            </Link>
          </>
        }
      />
      {courses.data?.length === 0 ? (
        <Card>
          <EmptyState title="No courses yet" icon={FileQuestionMark}>
            Create a course first.
          </EmptyState>
        </Card>
      ) : (
        <div className="stack question-bank-page">
          <section className="question-bank-stats" aria-label="Question statistics">
            <StatCard label="All Questions" value={counts.data?.all} detail="Across this course" loading={counts.loading} error={!!counts.error} />
            <StatCard label="Approved" value={counts.data?.approved} detail="Available for exam selection" loading={counts.loading} error={!!counts.error} />
            <StatCard label="Drafts" value={counts.data?.drafts} detail="Waiting for lecturer review" loading={counts.loading} error={!!counts.error} />
            <StatCard label="Rejected / Archived" value={counts.data?.rejectedArchived} detail="Excluded from exam selection" loading={counts.loading} error={!!counts.error} />
          </section>
          <Card title="Reusable course questions" className="question-bank-panel">
            <div className="stack">
              <QuestionFilters picker={picker} filters={f} changeFilter={filter} topics={topics} />
              <Loader state={list}>
                {(p) =>
                  !p ? (
                    <EmptyState title="No questions found" icon={FileQuestionMark}>
                      Add a question, or generate AI drafts for a lecturer to review.
                    </EmptyState>
                  ) : (
                    <BankQuestionList
                      p={p}
                      onView={setViewing}
                      onEdit={setEditing}
                      onReview={setViewing}
                      setF={setF}
                      filters={f}
                    />
                  )
                }
              </Loader>
            </div>
          </Card>
          <div className="question-bank-lifecycle">
            <Info size={16} aria-hidden="true" />
            <div>
              <strong>A review-first question lifecycle</strong>
              <p>Draft → lecturer review → approved. Reject unsuitable AI drafts with a reason, or archive retired questions. Only approved questions can be selected for an exam.</p>
            </div>
          </div>
        </div>
      )}
      <EditQuestionModal
        editing={editing}
        setEditing={setEditing}
        courseId={cid}
        list={list}
        onSaved={() => counts.reload()}
      />
      <Modal
        open={viewing !== null}
        wide
        title={viewing?.status === 'DRAFT' ? 'Review draft question' : 'View question'}
        onClose={() => setViewing(null)}
      >
        {viewing ? (
          <div className="stack">
            <QuestionView q={viewing} />
            <div className="form-actions question-review-actions">
              {viewing.status === 'DRAFT' ? (
                <>
                  <Button
                    onClick={() => {
                      void act(() => questionsApi.setQuestionStatus(viewing.id, 'APPROVED'), 'Approved')
                      setViewing(null)
                    }}
                  >
                    Approve
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      reject(viewing)
                      setViewing(null)
                    }}
                  >
                    <X size={15} /> Reject
                  </Button>
                </>
              ) : null}
              {viewing.status !== 'ARCHIVED' ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditing(viewing)
                    setViewing(null)
                  }}
                >
                  <Pencil size={15} /> Edit Question
                </Button>
              ) : null}
              {viewing.status !== 'ARCHIVED' ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    void act(() => questionsApi.setQuestionStatus(viewing.id, 'ARCHIVED'), 'Archived')
                    setViewing(null)
                  }}
                >
                  <Archive size={15} /> Archive
                </Button>
              ) : null}
              {(viewing.status === 'DRAFT' || viewing.status === 'REJECTED') && viewing.usedInExams === 0 ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    void act(() => questionsApi.deleteQuestion(viewing.id), 'Deleted')
                    setViewing(null)
                  }}
                >
                  <Trash2 size={15} /> Delete
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  )
}

function StatCard({
  label,
  value,
  detail,
  loading,
  error,
}: {
  label: string
  value?: number
  detail: string
  loading: boolean
  error: boolean
}) {
  return (
    <Card className="question-bank-stat">
      <span className="muted small">{label}</span>
      <strong className="question-bank-stat-value" aria-live="polite">
        {loading ? '…' : error ? '—' : value ?? '—'}
      </strong>
      <span className="question-bank-stat-detail">{detail}</span>
    </Card>
  )
}
