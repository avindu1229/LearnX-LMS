import { MessageSquarePlus } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { packagesApi } from '../api/packagesApi'

/** Only an admin adds classes. Here the lecturer asks for one, and the admins get a message. */
export function AskForClassCard({ courseId }: { courseId: number }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await packagesApi.ask(courseId, name)
      notify.success('Sent. You get a message when an admin adds the class.')
      setName('')
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card title="Do you need another class?" icon={MessageSquarePlus}>
      <form className="form" onSubmit={submit}>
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
            Ask for a class
          </Button>
        </div>
      </form>
    </Card>
  )
}
