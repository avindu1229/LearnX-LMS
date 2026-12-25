import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextArea } from '../../../components/FormFields'

/** What FeedbackAndSave needs. */
type FeedbackAndSaveProps = {
  released: boolean
  overall: string
  setOverall: Dispatch<SetStateAction<string>>
  total: number
  max: number
  busy: boolean
  save: () => Promise<void>
}

/** The comment for the whole exam, the total, and the save button. */
export function FeedbackAndSave({
  released,
  overall,
  setOverall,
  total,
  max,
  busy,
  save,
}: FeedbackAndSaveProps) {
  return (
    <Card>
      <TextArea
        label="Overall feedback"
        rows={2}
        maxLength={2000}
        disabled={released}
        value={overall}
        onChange={(e) => setOverall(e.target.value)}
      />
      <div className="row-between mt">
        <strong>
          Total: {total} / {max}
        </strong>
        <Button loading={busy} disabled={released} onClick={save}>
          Save marks
        </Button>
      </div>
    </Card>
  )
}
