import { Button } from '../../../components/Button'
import { SelectField, TextArea, TextField } from '../../../components/FormFields'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'
import type { Question } from '../api/questionsApi'
import { AnswerOptionsEditor } from './AnswerOptionsEditor'
import { QuestionSettings } from './QuestionSettings'
import { useQuestionForm } from './useQuestionForm'

/** Create or edit one question. The form changes with the question type. */
export function QuestionForm({
  courseId,
  question,
  onSaved,
}: {
  courseId: number
  question?: Question
  onSaved: (q: Question) => void
}) {
  const topics = useApi(() => coursesApi.topics(courseId), [courseId])
  const { v, busy, topicId, set, save } = useQuestionForm(question, topics, courseId, onSaved)

  return (
    <form className="stack" onSubmit={save}>
      <QuestionSettings topicId={topicId} change={set} topics={topics} values={v} />
      <TextArea
        label="Question"
        required
        minLength={3}
        maxLength={4000}
        rows={3}
        value={v.text}
        onChange={(e) => set({ text: e.target.value })}
      />

      {v.type === 'MCQ' ? <AnswerOptionsEditor values={v} change={set} /> : null}
      {v.type === 'TRUE_FALSE' ? (
        <SelectField
          label="Correct answer"
          value={v.correctAnswer}
          onChange={(e) => set({ correctAnswer: e.target.value as 'TRUE' | 'FALSE' })}
        >
          <option value="TRUE">True</option>
          <option value="FALSE">False</option>
        </SelectField>
      ) : null}
      {v.type === 'FILL_BLANK' ? (
        <TextField
          label="Accepted answers"
          hint="Separate with commas, e.g. newton, N (capital letters and extra spaces are ignored)"
          value={v.acceptedAnswers?.join(', ')}
          onChange={(e) => set({ acceptedAnswers: e.target.value.split(',').map((a) => a.trimStart()) })}
        />
      ) : null}
      {v.type === 'SHORT_ANSWER' || v.type === 'STRUCTURED' || v.type === 'ESSAY' ? (
        <TextArea
          label="Model answer / marking guide"
          hint="Only you see this when marking."
          rows={3}
          value={v.modelAnswer}
          onChange={(e) => set({ modelAnswer: e.target.value })}
        />
      ) : null}
      <TextArea
        label="Explanation (shown to students after results are released)"
        rows={2}
        value={v.explanation}
        onChange={(e) => set({ explanation: e.target.value })}
      />
      <div className="form-actions">
        <Button loading={busy} disabled={!topicId}>
          {question ? 'Save changes' : 'Save question'}
        </Button>
      </div>
    </form>
  )
}
