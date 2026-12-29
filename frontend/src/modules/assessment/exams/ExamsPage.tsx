import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { PageHeader } from '../../../components/PageHeader'
import { Pagination } from '../../../components/Pagination'
import { Tabs } from '../../../components/Tabs'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'
import { examOverviewApi, type ExamCategory } from '../api/examOverviewApi'
import { ExamOverviewCards } from './ExamOverviewCards'
import { ExamOverviewFilters } from './ExamOverviewFilters'
import { ExamOverviewTable } from './ExamOverviewTable'
import { NewExam } from './NewExam'

const PAGE_SIZE = 5
const tabs: { value: ExamCategory; label: string }[] = [
  { value: 'ALL', label: 'All Exams' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'DRAFTS', label: 'Drafts' },
]

/** Lecturer overview: live totals, lifecycle tabs, searchable exam rows and direct actions. */
export function ExamsPage() {
  const [creating, setCreating] = useState(false)
  const [category, setCategory] = useState<ExamCategory>('ALL')
  const [status, setStatus] = useState('')
  const [courseId, setCourseId] = useState(0)
  const [searchText, setSearchText] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const courses = useApi(coursesApi.mine, [])

  // Debounce title search so typing does not send a request for every character.
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchText.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [searchText])

  const list = useApi(
    () => examOverviewApi.list({ search: search || undefined, courseId: courseId || undefined,
      category, status: status ? (status as 'DRAFT' | 'SCHEDULED' | 'CANCELLED' | 'ARCHIVED') : undefined,
      page, pageSize: PAGE_SIZE }),
    [search, courseId, category, status, page],
  )

  const resetPage = () => setPage(1)
  return (
    <>
      <PageHeader
        title="Exams"
        subtitle="Manage upcoming assessments and completed exams for your assigned courses."
        actions={<Button onClick={() => setCreating(true)}><Plus size={16} /> Create Exam</Button>}
      />
      <Loader state={list}>
        {(result) => (
          <div className="stack">
            <ExamOverviewCards summary={result.summary} />
            <Tabs value={category} onChange={(value) => { setCategory(value); resetPage() }} tabs={tabs} />
            <Card title="Course exams">
              <ExamOverviewFilters
                searchText={searchText}
                onSearch={(value) => { setSearchText(value); resetPage() }}
                courseId={courseId}
                onCourse={(value) => { setCourseId(value); resetPage() }}
                status={status}
                onStatus={(value) => { setStatus(value); resetPage() }}
                courses={courses.data ?? []}
              />
              <div className="mt"><ExamOverviewTable items={result.items} /></div>
              <div className="row-between mt small muted">
                <span>Showing {result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1} to
                  {' '}{Math.min(result.page * result.pageSize, result.total)} of {result.total} records</span>
                <Pagination page={result.page} pageSize={result.pageSize} total={result.total} onPage={setPage} />
              </div>
            </Card>
            <Alert kind="info">
              <strong>From assessment to insight</strong>
              <div className="small">Completed exams move through marking, verification, and release. Students see results after they are released.</div>
            </Alert>
          </div>
        )}
      </Loader>
      <Modal open={creating} title="Create Exam" onClose={() => setCreating(false)}>
        {creating ? <NewExam /> : null}
      </Modal>
    </>
  )
}
