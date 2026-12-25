import { Library, ListChecks, Swords } from 'lucide-react'
import { Link } from 'react-router'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { marksApi } from '../api/marksApi'
import type { Performance } from '../api/progressApi'
import { NextStepCard } from '../shared/NextStepCard'
import '../styles/layout.css'
import '../styles/marks.css'
import { ExamMarksCard } from './ExamMarksCard'
import { PracticeMarksCard } from './PracticeMarksCard'
import { marksOf } from './markKinds'

/** My marks, one card for each kind: exams, practice, question bank and challenges. */
export function MyMarksCards({ courses }: { courses: Performance['courses'] }) {
  const state = useApi(marksApi.mine, [])
  const plan = <Link to="/student/study-plan">study plan</Link>
  return (
    <Loader state={state}>
      {({ marks, waiting }) => (
        <>
          <div className="m4-split">
            <ExamMarksCard marks={marksOf(marks, 'QUIZ', 'PAPER')} waiting={waiting} courses={courses} />
            <NextStepCard />
          </div>
          <div className="mark-cards">
            <PracticeMarksCard
              title="Practice"
              icon={ListChecks}
              marks={marksOf(marks, 'PRACTICE')}
              empty={<>Try some <Link to="/practice">practice questions</Link>.</>}
            />
            <PracticeMarksCard
              title="Question bank"
              icon={Library}
              marks={marksOf(marks, 'QUESTION_BANK')}
              empty={<>Start a task in your {plan} and answer its questions.</>}
            />
            <PracticeMarksCard
              title="Challenges"
              icon={Swords}
              marks={marksOf(marks, 'CHALLENGE')}
              empty="Answer a challenge from a classmate to see your mark here."
            />
          </div>
        </>
      )}
    </Loader>
  )
}
