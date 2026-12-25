import { UserSearch } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { useApi } from '../../../lib/useApi'
import { classApi } from '../api/classApi'
import { PageHero } from '../shared/PageHero'
import { InsightCard } from './InsightCard'
import { NoClasses } from './NoClasses'
import { StudentListCard } from './StudentListCard'
import { type ClassPick, useClassPick } from './useClassPick'

/** Lecturer: students of a course (weakest first) and one student's learning profile. */
export function StudentInsightsPage() {
  const pick = useClassPick()
  return (
    <Loader state={pick.courses}>
      {() => (pick.cid ? <ClassStudents key={pick.cid} pick={pick} /> : <NoClasses />)}
    </Loader>
  )
}

/** The students of one class. The weakest student is open first. */
function ClassStudents({ pick }: { pick: ClassPick }) {
  const { cid, course, picker } = pick
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const list = useApi(() => classApi.classStudents(cid, search), [cid, search])
  const chosen = Number(params.get('student')) || list.data?.[0]?.studentId || 0
  const weak = course?.strugglingStudents ?? 0
  return (
    <>
      <PageHero
        look="lecturer"
        icon={UserSearch}
        page="Student insights"
        title={weak ? `${weak} of ${course?.students} students have a weak topic` : 'No student has a weak topic'}
        subtitle="Open a student to see where they need help."
      >
        {picker}
      </PageHero>
      <div className="insight-split">
        <StudentListCard
          list={list}
          search={search}
          setSearch={setSearch}
          chosen={chosen}
          choose={(id) => setParams({ course: String(cid), student: String(id) })}
        />
        {chosen ? (
          <StudentProfile key={chosen} studentId={chosen} cid={cid} />
        ) : (
          <Card>
            <EmptyState title="No student to show" icon={UserSearch} />
          </Card>
        )}
      </div>
    </>
  )
}

/** Loads one student and shows the profile. */
function StudentProfile({ studentId, cid }: { studentId: number; cid: number }) {
  const insight = useApi(() => classApi.insight(studentId, cid), [studentId, cid])
  return <Loader state={insight}>{(data) => <InsightCard insight={data} />}</Loader>
}
