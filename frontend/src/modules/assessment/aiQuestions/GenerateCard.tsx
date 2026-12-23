import { Sparkles } from 'lucide-react'
import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import type { ApiState } from '../../../lib/useApi'
import type { Topic } from '../../courses/api/coursesApi'
import { DraftOptions, type DraftRequest } from './DraftOptions'

/** What GenerateCard needs. */
type GenerateCardProps = {
  picker: ReactNode
  topicId: number
  setRequest: Dispatch<SetStateAction<DraftRequest>>
  request: DraftRequest
  topics: ApiState<Topic[]>
  busy: boolean
  generate: () => Promise<void>
}

/** Ask the AI for new questions. */
export function GenerateCard({
  picker,
  topicId,
  setRequest,
  request,
  topics,
  busy,
  generate,
}: GenerateCardProps) {
  return (
    <Card ai title="Generate drafts" icon={Sparkles}>
      <DraftOptions
        picker={picker}
        topicId={topicId}
        setRequest={setRequest}
        request={request}
        topics={topics}
      />
      <TextField
        label="Focus (optional)"
        placeholder="e.g. units and formulas"
        maxLength={300}
        value={request.focus}
        onChange={(e) => setRequest({ ...request, focus: e.target.value })}
      />
      <div className="form-actions">
        <Button variant="ai" loading={busy} disabled={!topicId} onClick={generate}>
          <Sparkles size={16} /> Generate drafts
        </Button>
      </div>
    </Card>
  )
}
