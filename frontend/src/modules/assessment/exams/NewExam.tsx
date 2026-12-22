import { useNavigate } from 'react-router'
import { type ExamInput, examsApi } from '../api/examsApi'
import { useCoursePick } from '../shared/useCoursePick'
import { ExamForm } from './ExamForm'

/** A new exam starts with these values. */
const blankExam: ExamInput = {
  title: '',
  examType: 'QUIZ',
  durationMinutes: 30,
  allowedAttempts: 1,
  shuffleQuestions: true,
  shuffleOptions: true,
  passPercentage: 40,
  instructions: '',
}

/** Pick a course, fill in the details, then open the new exam. */
export function NewExam() {
  const { cid, picker } = useCoursePick()
  const navigate = useNavigate()
  return (
    <div className="stack">
      {picker}
      <ExamForm
        initial={blankExam}
        label="Create exam"
        onSubmit={async (v) => {
          const e = await examsApi.createExam(cid, v)
          navigate(`/lecturer/exams/${e.id}`)
        }}
      />
    </div>
  )
}
