import { SelectField, TextField } from '../../../components/FormFields'

/** What the person can change on the profile page. */
export type ProfileFields = {
  fullName: string
  phone: string
  institution: string
  department: string
  qualification: string
  preferredLanguage: string
}

/** School and learning language. */
export function StudentProfileFields({
  form,
  change,
}: {
  form: ProfileFields
  change: (key: keyof ProfileFields) => (e: { target: { value: string } }) => void
}) {
  return (
    <>
      <TextField
        label="School / institution"
        name="institution"
        maxLength={150}
        value={form.institution}
        onChange={change('institution')}
      />
      <SelectField
        label="Learning language"
        hint="The AI tutor, practice and flashcards use this language first."
        value={form.preferredLanguage}
        onChange={change('preferredLanguage')}
      >
        <option value="EN">English</option>
        <option value="SI">සිංහල (Sinhala)</option>
        <option value="BI">Singlish (Sinhala + English)</option>
      </SelectField>
    </>
  )
}

/** Department and qualification. */
export function LecturerProfileFields({
  form,
  change,
}: {
  form: ProfileFields
  change: (key: keyof ProfileFields) => (e: { target: { value: string } }) => void
}) {
  return (
    <>
      <TextField
        label="Department or subject area"
        name="department"
        required
        maxLength={150}
        value={form.department}
        onChange={change('department')}
      />
      <TextField
        label="Qualification"
        name="qualification"
        maxLength={200}
        value={form.qualification}
        onChange={change('qualification')}
      />
    </>
  )
}
