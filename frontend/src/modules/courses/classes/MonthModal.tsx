import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { errorMessage } from '../../../lib/useApi'
import { type Month, monthsApi } from '../api/monthsApi'

/** What MonthModal needs. With `month` it changes the title, without it adds a new month. */
type MonthModalProps = {
  classId: number
  period: string
  month?: Month
  onClose: () => void
  /** Gives the month back, like 2026-12. */
  onSaved: (period: string) => void
}

/** The window to add a month, or to change its title. */
export function MonthModal({ classId, period, month, onClose, onSaved }: MonthModalProps) {
  const [chosen, setChosen] = useState(period)
  const [title, setTitle] = useState(month?.title ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      if (month) await monthsApi.rename(month.id, title)
      else await monthsApi.add(classId, chosen, title)
      onSaved(chosen)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }
  return (
    <Modal open title={month ? 'Change the title' : 'Add a month'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {error ? <Alert>{error}</Alert> : null}
        {month ? null : (
          <TextField
            label="Month"
            name="period"
            type="month"
            required
            value={chosen}
            onChange={(e) => setChosen(e.target.value)}
          />
        )}
        <TextField
          label="What do you teach in this month?"
          name="title"
          maxLength={150}
          placeholder="For example: Atoms and bonds"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="form-actions">
          <Button type="submit" loading={busy}>
            {month ? 'Save' : 'Add month'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
