import { ClipboardList } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import type { Mark, WaitingExam } from '../api/marksApi'
import type { Performance } from '../api/progressApi'
import { RateBar } from '../shared/RateBar'
import '../styles/marks.css'
import { MarkNumbers } from './MarkNumbers'
import { MarksChart } from './MarksChart'
import { WaitingExamList } from './WaitingExamList'
import { markKinds } from './markKinds'

/** More bars than this are too thin to read. */
const MAX_BARS = 16

/** What ExamMarksCard needs. */
type ExamMarksCardProps = { marks: Mark[]; waiting: WaitingExam[]; courses: Performance['courses'] }

/** The marks of "My exams": quizzes and papers. With two or more courses it also compares the courses. */
export function ExamMarksCard({ marks, waiting, courses }: ExamMarksCardProps) {
  return (
    <Card title="My exams" icon={ClipboardList} actions={<Link to="/student/results">See all results</Link>}>
      <WaitingExamList exams={waiting} />
      {marks.length === 0 ? (
        <p className="muted">The marks of your quizzes and papers appear here.</p>
      ) : (
        <>
          <MarkNumbers marks={marks} />
          <ExamColors />
          <MarksChart marks={marks.slice(-MAX_BARS)} height={250} />
        </>
      )}
      {courses.length > 1 ? (
        <div className="stack mt">
          {courses.map((c) => (
            <RateBar key={c.courseId} label={c.title} percent={Number(c.percentage)} />
          ))}
        </div>
      ) : null}
    </Card>
  )
}

/** Explains the two colours of the exam chart. */
function ExamColors() {
  return (
    <div className="mark-colors">
      {[markKinds.QUIZ, markKinds.PAPER].map((kind) => (
        <span key={kind.label}>
          <i style={{ background: kind.color }} /> {kind.label}
        </span>
      ))}
    </div>
  )
}
