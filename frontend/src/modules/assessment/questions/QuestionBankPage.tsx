import { FileQuestionMark, Plus, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'
import { type Question, questionsApi } from '../api/questionsApi'
import { useCoursePick } from '../shared/useCoursePick'
import { BankQuestionList } from './BankQuestionList'
import { EditQuestionModal } from './EditQuestionModal'
import { type QuestionFilter, QuestionFilters } from './QuestionFilters'
import { useQuestionActions } from './useQuestionActions'

/** Lecturer: all official questions of a course. New and edited questions are DRAFT until approved. */
export function QuestionBankPage() {
  const { courses, cid, picker } = useCoursePick()
  const topics = useApi(() => (cid ? coursesApi.topics(cid) : Promise.resolve([])), [cid])
  const [f, setF] = useState<QuestionFilter>({
    topicId: 0,
    type: '',
    difficulty: '',
    status: '',
    search: '',
    page: 1,
  })
  const list = useApi(
    () =>
      cid ? questionsApi.questions(cid, { ...f, topicId: f.topicId || undefined }) : Promise.resolve(null),
    [cid, f],
  )
  const [editing, setEditing] = useState<Question | 'new' | null>(null)
  const filter = (patch: Partial<QuestionFilter>) => setF({ ...f, ...patch, page: 1 })

  const { act, reject } = useQuestionActions(list)

  return (
    <>
      <PageHeader
        title="Question bank"
        subtitle="Official exam questions for each course. Only approved questions can go into an exam."
        actions={
          <>
            <Link to="/lecturer/questions/ai" className="btn btn-ai">
              <Sparkles size={16} /> AI questions
            </Link>
            <Button disabled={!cid} onClick={() => setEditing('new')}>
              <Plus size={16} /> New question
            </Button>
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
        <div className="stack">
          <QuestionFilters picker={picker} filters={f} changeFilter={filter} topics={topics} />
          <Loader state={list}>
            {(p) =>
              !p || p.items.length === 0 ? (
                <Card>
                  <EmptyState title="No questions here yet" icon={FileQuestionMark}>
                    Add one, or let AI draft some for you to review.
                  </EmptyState>
                </Card>
              ) : (
                <BankQuestionList
                  p={p}
                  runAction={act}
                  reject={reject}
                  setEditing={setEditing}
                  setF={setF}
                  filters={f}
                />
              )
            }
          </Loader>
        </div>
      )}
      <EditQuestionModal editing={editing} setEditing={setEditing} courseId={cid} list={list} />
    </>
  )
}
