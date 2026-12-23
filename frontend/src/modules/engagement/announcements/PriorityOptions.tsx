import type { Dispatch, SetStateAction } from 'react'
import { SelectField, TextField } from '../../../components/FormFields'
import type { Draft } from './useSaveAnnouncement'

/** How important it is, and until when it is shown. */
export function PriorityOptions({
  values,
  setValues,
}: {
  values: Draft
  setValues: Dispatch<SetStateAction<Draft>>
}) {
  return (
    <div className="row">
      <SelectField
        label="Priority"
        value={values.priority}
        onChange={(e) => setValues({ ...values, priority: e.target.value })}
      >
        <option value="NORMAL">Normal</option>
        <option value="IMPORTANT">Important</option>
        <option value="URGENT">Urgent</option>
      </SelectField>
      <TextField
        label="Hide after (optional)"
        type="date"
        value={values.expiresAt}
        onChange={(e) => setValues({ ...values, expiresAt: e.target.value })}
      />
    </div>
  )
}
