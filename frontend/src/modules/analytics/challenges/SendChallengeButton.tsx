import { Swords } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { questionBankApi } from '../api/questionBankApi'

/** Sends a short paper about this topic to the class. */
export function SendChallengeButton({ topicId }: { topicId: number }) {
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  /** Asks the server to make the challenge. */
  const send = async () => {
    setBusy(true)
    try {
      await questionBankApi.sendChallenge(topicId)
      setSent(true)
      notify.success('Challenge sent to your class')
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant="secondary" loading={busy} disabled={sent} onClick={send}>
      <Swords size={16} /> {sent ? 'Challenge sent' : 'Challenge my class'}
    </Button>
  )
}
