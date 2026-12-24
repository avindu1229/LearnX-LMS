import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { packagesApi } from '../api/packagesApi'

/** Only an admin adds classes. Here the lecturer asks for one, and the admins get a message. */
export function AskForClassModal({ courseId, onClose }: { courseId: number; onClose: () => void }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await packagesApi.ask(courseId, name)
      notify.success('Sent. You get a message when an admin adds the class.')
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }
  return (
    <Modal open title="Ask an admin for one more class" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          label="Which class?"
          name="className"
          required
          minLength={2}
          maxLength={200}
          placeholder="For example: a paper class"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="form-actions">
          <Button type="submit" loading={busy}>
            Send
          </Button>
        </div>
      </form>
    </Modal>
  )
}
