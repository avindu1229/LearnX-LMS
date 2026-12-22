import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'

/** What SubmitExamModal needs. */
type SubmitExamModalProps = {
  confirming: boolean
  setConfirming: Dispatch<SetStateAction<boolean>>
  unanswered: number
  submitting: boolean
  finish: () => Promise<void>
}

/** Asks "are you sure?" before the exam is handed in. */
export function SubmitExamModal({
  confirming,
  setConfirming,
  unanswered,
  submitting,
  finish,
}: SubmitExamModalProps) {
  return (
    <Modal open={confirming} title="Submit your exam?" onClose={() => setConfirming(false)}>
      <div className="stack">
        {unanswered > 0 ? (
          <Alert kind="warning">
            You have {unanswered} unanswered question{unanswered > 1 ? 's' : ''}.
          </Alert>
        ) : (
          <Alert kind="success">You answered every question.</Alert>
        )}
        <p>After submitting you cannot change your answers.</p>
        <div className="row">
          <Button loading={submitting} onClick={finish}>
            Yes, submit
          </Button>
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            Keep working
          </Button>
        </div>
      </div>
    </Modal>
  )
}
