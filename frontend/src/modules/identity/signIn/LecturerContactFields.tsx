import { TextField } from '../../../components/FormFields'
import { PhoneField } from '../shared/PhoneField'
import type { LecturerFormPart } from './lecturerForm'

/** Part 1 of the application: who you are and how we can reach you. */
export function LecturerContactFields({ form, change }: LecturerFormPart) {
  return (
    <>
      <h2 className="form-part">1. About you</h2>
      <TextField
        label="Full name"
        name="fullName"
        autoComplete="name"
        required
        minLength={2}
        maxLength={100}
        placeholder="e.g. Nimal Perera"
        value={form.fullName}
        onChange={change('fullName')}
      />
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
      </div>
    </>
  )
}
