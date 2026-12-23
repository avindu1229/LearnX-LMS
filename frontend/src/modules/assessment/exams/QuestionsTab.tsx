import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'
import { useApi } from '../../../lib/useApi'
import type { Exam, ExamQuestion } from '../api/examsApi'
import { questionsApi } from '../api/questionsApi'
import { type AutoPick, AutoPickCard } from './AutoPickCard'
import { ExamQuestionRow } from './ExamQuestionRow'
import { PickFromBankModal } from './PickFromBankModal'
import { useExamQuestionActions } from './useExamQuestionActions'

/** Which questions are in the exam, and how many marks each gives. */
export function QuestionsTab({
  exam,
  questions,
  onChange,
}: {
  exam: Exam
  questions: ExamQuestion[]
  onChange: () => void
}) {
  const draft = exam.status === 'DRAFT'
  const [picking, setPicking] = useState(false)
  const bank = useApi(
    () => (picking ? questionsApi.questions(exam.courseId, { status: 'APPROVED' }) : Promise.resolve(null)),
    [picking],
  )
  const [auto, setAuto] = useState<AutoPick>({ count: 10, EASY: 40, MEDIUM: 40, HARD: 20 })
  const { save, current, move, autoPick } = useExamQuestionActions(exam, onChange, questions, auto)

  return (
    <div className="stack">
      <Card
        title={`Questions · ${exam.totalMarks} marks in total`}
        actions={
          draft ? (
            <Button className="btn-sm" onClick={() => setPicking(true)}>
              <Plus size={14} /> Add from bank
            </Button>
          ) : null
        }
      >
        {questions.length === 0 ? (
          <EmptyState title="No questions yet">
            Add approved questions from the question bank, or auto-pick below.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Question</th>
                  <th>Type</th>
                  <th>Difficulty</th>
                  <th>Marks</th>
                  {draft ? <th /> : null}
                </tr>
              </thead>
              <tbody>
                {questions.map((q, i) => (
                  <ExamQuestionRow
                    key={q.questionId}
                    question={q}
                    draft={draft}
                    save={save}
                    current={current}
                    index={i}
                    move={move}
                    questions={questions}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {draft ? <AutoPickCard auto={auto} setAuto={setAuto} autoPick={autoPick} /> : null}
      <PickFromBankModal
        picking={picking}
        setPicking={setPicking}
        bank={bank}
        current={current}
        save={save}
      />
    </div>
  )
}
