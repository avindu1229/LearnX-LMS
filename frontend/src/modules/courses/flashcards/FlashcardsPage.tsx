import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { useApi } from '../../../lib/useApi'
import { type CourseSummary, coursesApi } from '../api/coursesApi'
import { JoinCourseFirst } from '../shared/JoinCourseFirst'
import { FlashcardsHome } from './FlashcardsHome'
import { OpenSet } from './OpenSet'
import { TodayReview } from './TodayReview'

/**
 * Flashcards. Students study their own cards and the cards of the lecturer.
 * Lecturers check the cards that the AI wrote, change them, and publish them.
 */
export function FlashcardsPage() {
  const lecturer = useCurrentUser().role === 'lecturer'
  const courses = useApi(coursesApi.mine, [])
  return (
    <div className="stack">
      <Loader state={courses}>
        {(list) => {
          if (list.length > 0) return <Flashcards courses={list} lecturer={lecturer} />
          return lecturer ? (
            <EmptyState title="An admin has not assigned you to a course yet" />
          ) : (
            <JoinCourseFirst />
          )
        }}
      </Loader>
    </div>
  )
}

/** Shows all sets, one open set (?set=5), or the cards of today (?today=1). */
function Flashcards({ courses, lecturer }: { courses: CourseSummary[]; lecturer: boolean }) {
  const [params, setParams] = useSearchParams()
  const [courseId, setCourseId] = useState(Number(params.get('course')) || courses[0].id)
  const setId = Number(params.get('set'))
  const close = () => setParams({ course: String(courseId) })

  if (setId) return <OpenSet key={setId} id={setId} lecturer={lecturer} onClose={close} />
  if (params.get('today')) return <TodayReview courseId={courseId} onClose={close} />
  return (
    <FlashcardsHome
      courses={courses}
      courseId={courseId}
      onCourse={setCourseId}
      lecturer={lecturer}
      onOpen={(id) => setParams({ course: String(courseId), set: String(id) })}
      onToday={() => setParams({ course: String(courseId), today: '1' })}
    />
  )
}
