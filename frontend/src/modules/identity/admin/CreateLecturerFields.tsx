import { TextField } from '../../../components/FormFields'
import { PhoneField } from '../shared/PhoneField'

/** What the admin types in the form. */
export type LecturerFields = {
  fullName: string
  email: string
  phone: string
  department: string
  qualification: string
}

/** An empty form. */
export const empty = { fullName: '', email: '', phone: '', department: '', qualification: '' }

/** The email and the phone number. */
export function EmailAndPhone({
  form,
  change,
}: {
  form: LecturerFields
  change: (key: keyof LecturerFields) => (e: { target: { value: string } }) => void
}) {
  return (
    <div className="form-row">
      <TextField
        label="Email"
        name="email"
        type="email"
        required
        maxLength={254}
        value={form.email}
        onChange={change('email')}
      />
      <PhoneField value={form.phone} onChange={change('phone')} />
    </div>
  )
}

/** Where the lecturer works, and the degree. */
export function DepartmentAndQualification({
  form,
  change,
}: {
  form: LecturerFields
  change: (key: keyof LecturerFields) => (e: { target: { value: string } }) => void
}) {
  return (
    <div className="form-row">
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
    </div>
  )
}
