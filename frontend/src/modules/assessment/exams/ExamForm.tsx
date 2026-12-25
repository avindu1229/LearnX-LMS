import { useState } from 'react'
import { Button } from '../../../components/Button'
import { TextArea, TextField } from '../../../components/FormFields'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import type { ExamInput } from '../api/examsApi'
import { ExamNumbers, ExamSwitches } from './ExamFormFields'

/** The details of an exam. New exams and existing exams both use it. */
export function ExamForm({
  initial,
  label,
  onSubmit,
  disabled,
}: {
  initial: ExamInput
  label: string
  onSubmit: (v: ExamInput) => Promise<void>
  disabled?: boolean
}) {
  const [v, setV] = useState<ExamInput>({
    ...initial,
    instructions: initial.instructions ?? '',
    description: initial.description ?? '',
  })
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await onSubmit({
        ...v,
        passPercentage: v.passPercentage === null || Number.isNaN(v.passPercentage) ? null : v.passPercentage,
      })
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      <fieldset disabled={disabled} className="stack" style={{ border: 0, padding: 0, margin: 0 }}>
        <TextField
          label="Title"
          required
          minLength={3}
          maxLength={150}
          value={v.title}
          onChange={(e) => setV({ ...v, title: e.target.value })}
        />
        <ExamNumbers values={v} setValues={setV} />
        <ExamSwitches values={v} setValues={setV} />
        <TextArea
          label="Instructions for students"
          rows={3}
          maxLength={4000}
          value={v.instructions}
          onChange={(e) => setV({ ...v, instructions: e.target.value })}
        />
        <div className="form-actions">
          <Button loading={busy}>{label}</Button>
        </div>
      </fieldset>
    </form>
  )
}
