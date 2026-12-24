import type { Dispatch, SetStateAction } from 'react'
import { SelectField, TextField } from '../../../components/FormFields'
import type { ExamInput } from '../api/examsApi'

/** Type, time, attempts and pass mark. */
export function ExamNumbers({
  values,
  setValues,
}: {
  values: ExamInput
  setValues: Dispatch<SetStateAction<ExamInput>>
}) {
  return (
    <div className="form-row">
      <SelectField
        label="Type"
        value={values.examType}
        onChange={(e) => setValues({ ...values, examType: e.target.value as ExamInput['examType'] })}
      >
        <option value="QUIZ">Quiz</option>
        <option value="MIDTERM">Midterm</option>
        <option value="FINAL">Final</option>
        <option value="MOCK">Mock</option>
      </SelectField>
      <TextField
        label="Duration (minutes)"
        type="number"
        min={1}
        max={300}
        value={values.durationMinutes}
        onChange={(e) => setValues({ ...values, durationMinutes: Number(e.target.value) })}
      />
      <TextField
        label="Attempts allowed"
        type="number"
        min={1}
        max={5}
        value={values.allowedAttempts}
        onChange={(e) => setValues({ ...values, allowedAttempts: Number(e.target.value) })}
      />
      <TextField
        label="Pass mark (%)"
        type="number"
        min={0}
        max={100}
        value={values.passPercentage ?? ''}
        onChange={(e) =>
          setValues({ ...values, passPercentage: e.target.value === '' ? null : Number(e.target.value) })
        }
      />
    </div>
  )
}

/** Mix the questions and the answer options, or keep them in order. */
export function ExamSwitches({
  values,
  setValues,
}: {
  values: ExamInput
  setValues: Dispatch<SetStateAction<ExamInput>>
}) {
  return (
    <div className="row">
      <label className="row small">
        <input
          type="checkbox"
          checked={values.shuffleQuestions}
          onChange={(e) => setValues({ ...values, shuffleQuestions: e.target.checked })}
        />{' '}
        Shuffle questions for each student
      </label>
      <label className="row small">
        <input
          type="checkbox"
          checked={values.shuffleOptions}
          onChange={(e) => setValues({ ...values, shuffleOptions: e.target.checked })}
        />{' '}
        Shuffle answer options
      </label>
    </div>
  )
}
