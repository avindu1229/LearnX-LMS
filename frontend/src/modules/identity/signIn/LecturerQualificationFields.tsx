import { SelectField, TextField } from '../../../components/FormFields'
import { qualificationLevels } from '../shared/qualificationLevels'
import type { LecturerFormPart } from './lecturerForm'

/** Part 2 of the application: what you studied. */
export function LecturerQualificationFields({ form, change }: LecturerFormPart) {
  return (
    <>
      <h2 className="form-part">2. Your qualifications</h2>
      <div className="form-row">
        <SelectField
          label="Highest qualification"
          name="qualificationLevel"
          required
          value={form.qualificationLevel}
          onChange={change('qualificationLevel')}
        >
          <option value="">Choose one</option>
          {Object.entries(qualificationLevels).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Qualification and institute"
          name="qualification"
          required
          minLength={2}
          maxLength={200}
          placeholder="e.g. BSc Physics, University of Colombo"
          value={form.qualification}
          onChange={change('qualification')}
        />
      </div>
    </>
  )
}
