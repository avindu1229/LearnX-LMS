import { UserSearch } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { useCoursePick } from '../../assessment/shared/useCoursePick'
import { classApi } from '../api/classApi'
import { InsightCard } from './InsightCard'
import { StudentListCard } from './StudentListCard'

/** Lecturer: students of a course (weakest first) and one student's learning profile. */
export function StudentInsightsPage() {
  const [params, setParams] = useSearchParams()
  const { cid, picker } = useCoursePick(Number(params.get('course')) || 0)
  const [search, setSearch] = useState('')
  const list = useApi(() => (cid ? classApi.classStudents(cid, search) : Promise.resolve([])), [cid, search])
  const studentId = Number(params.get('student')) || 0
  const insight = useApi(
    () => (cid && studentId ? classApi.insight(studentId, cid) : Promise.resolve(null)),
    [cid, studentId],
  )
  return (
    <>
      <PageHeader
        title="Student insights"
        subtitle="Only students active in your course. Use it to help someone who is falling behind."
      />
      <div className="grid-2">
        <StudentListCard
          picker={picker}
          search={search}
          setSearch={setSearch}
          list={list}
          studentId={studentId}
          setParams={setParams}
          cid={cid}
        />
        <Loader state={insight}>
          {(i) =>
            !i ? (
              <Card>
                <EmptyState title="Choose a student" icon={UserSearch}>
                  Pick a student to see their topics, results and what the system recommends.
                </EmptyState>
              </Card>
            ) : (
              <InsightCard insight={i} cid={cid} />
            )
          }
        </Loader>
      </div>
    </>
  )
}
