import { TextField } from '../../../components/FormFields'

/** What the admin types in the form. */
export type LecturerFields = {
  fullName: string
  email: string
  lecturerNumber: string
  department: string
  qualification: string
}

/** An empty form. */
export const empty = { fullName: '', email: '', lecturerNumber: '', department: '', qualification: '' }

/** The email and the lecturer ID. */
export function EmailAndNumber({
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
      <TextField
        label="Lecturer ID"
        name="lecturerNumber"
        required
        minLength={3}
        maxLength={30}
        value={form.lecturerNumber}
        onChange={change('lecturerNumber')}
      />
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
        label="Department"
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
