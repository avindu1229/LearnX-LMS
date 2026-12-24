import { TextArea, TextField } from '../../../components/FormFields'
import type { LecturerFormPart } from './lecturerForm'

/** Part 3 of the application: what you teach and your experience. */
export function LecturerTeachingFields({ form, change }: LecturerFormPart) {
  return (
    <>
      <h2 className="form-part">3. Your teaching</h2>
      <div className="form-row">
        <TextField
          label="Department or subject area"
          name="department"
          required
          minLength={2}
          maxLength={150}
          placeholder="e.g. Physics"
          value={form.department}
          onChange={change('department')}
        />
        <TextField
          label="Years of teaching experience"
          name="yearsExperience"
          type="number"
          required
          min={0}
          max={60}
          placeholder="e.g. 5"
          value={form.yearsExperience}
          onChange={change('yearsExperience')}
        />
        <TextField
          label="Current workplace"
          name="workplace"
          maxLength={150}
          placeholder="School, institute or university"
          value={form.workplace}
          onChange={change('workplace')}
        />
        <TextField
          label="LinkedIn or website"
          name="profileLink"
          type="url"
          maxLength={300}
          placeholder="https://"
          value={form.profileLink}
          onChange={change('profileLink')}
        />
      </div>
      <TextArea
        label="About your teaching"
        name="aboutTeaching"
        required
        minLength={30}
        maxLength={1000}
        hint="What have you taught, and what do you want to teach on LearnX? At least 30 characters."
        value={form.aboutTeaching}
        onChange={change('aboutTeaching')}
      />
    </>
  )
}
