import { IdCard } from 'lucide-react'
import { SelectField, TextField } from '../../../components/FormFields'
import { PhoneField } from '../shared/PhoneField'

/** What a student types in the form. */
export type StudentFields = {
  fullName: string
  email: string
  phone: string
  institution: string
  preferredLanguage: string
}

/** Email, phone, school and learning language. */
export function StudentDetails({
  form,
  change,
}: {
  form: StudentFields
  change: (key: keyof StudentFields) => (e: { target: { value: string } }) => void
}) {
  return (
    <div className="form-row">
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
        placeholder="you@example.com"
        value={form.email}
        onChange={change('email')}
      />
      <PhoneField value={form.phone} onChange={change('phone')} />
      <TextField
        label="School / institution"
        name="institution"
        maxLength={150}
        value={form.institution}
        onChange={change('institution')}
      />
      <SelectField
        label="I want to learn in"
        name="preferredLanguage"
        value={form.preferredLanguage}
        onChange={change('preferredLanguage')}
      >
        <option value="EN">English</option>
        <option value="SI">සිංහල (Sinhala)</option>
        <option value="BI">Singlish (Sinhala + English)</option>
      </SelectField>
    </div>
  )
}

/** Tells the student that the student ID comes automatically. */
export function StudentIdNote() {
  return (
    <div className="id-note">
      <IdCard size={18} />
      <span>
        Your <strong>student ID</strong> (like 001A) is created for you automatically. You will see it after
        sign-up and on your profile.
      </span>
    </div>
  )
}
