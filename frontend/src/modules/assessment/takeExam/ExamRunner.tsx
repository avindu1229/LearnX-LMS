import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../../components/Button'
import { PageHeader } from '../../../components/PageHeader'
import type { Attempt, AttemptQuestion } from '../api/takeExamApi'
import { ExamSideBar } from './ExamSideBar'
import { QuestionCard } from './QuestionCard'
import { SubmitExamModal } from './SubmitExamModal'
import { useExamEvents } from './useExamEvents'
import { useExamTimer } from './useExamTimer'
import { type Save, useSaveAnswer } from './useSaveAnswer'

/** The exam room: one question at a time, with a timer. */
export function ExamRunner({ attempt, onClosed }: { attempt: Attempt; onClosed: (a: Attempt) => void }) {
  const { timeLeft, submitting, finish } = useExamTimer(attempt, onClosed)
  const [questions, setQuestions] = useState<AttemptQuestion[]>(attempt.questions)
  const [index, setIndex] = useState(0)
  const [save, setSave] = useState<Save>('idle')
  const [confirming, setConfirming] = useState(false)
  const navigate = useNavigate()
  const q = questions[index]

  useExamEvents(attempt, q)

  const { answer, flag } = useSaveAnswer(setSave, attempt, onClosed, setQuestions, questions, q)
  const answered = (x: AttemptQuestion) => !!(x.answer?.optionId || x.answer?.text?.trim())
  const unanswered = questions.filter((x) => !answered(x)).length
  const minutes = Math.floor(timeLeft / 60000)
  const seconds = Math.floor((timeLeft % 60000) / 1000)

  return (
    <>
      <PageHeader
        title={attempt.examTitle}
        subtitle={`Question ${index + 1} of ${questions.length}`}
        actions={
          <Button variant="ghost" onClick={() => navigate('/student/exams')}>
            Leave (timer keeps running)
          </Button>
        }
      />
      <div className="exam-layout">
        <QuestionCard
          index={index}
          question={q}
          flag={flag}
          answer={answer}
          setIndex={setIndex}
          save={save}
          questions={questions}
          setConfirming={setConfirming}
        />
        <ExamSideBar
          timeLeft={timeLeft}
          minutes={minutes}
          seconds={seconds}
          questions={questions}
          answered={answered}
          index={index}
          setIndex={setIndex}
          unanswered={unanswered}
          setConfirming={setConfirming}
        />
      </div>
      <SubmitExamModal
        confirming={confirming}
        setConfirming={setConfirming}
        unanswered={unanswered}
        submitting={submitting}
        finish={finish}
      />
    </>
  )
}
