import { TextField } from '../../../components/FormFields'

/** What PhoneField needs. */
type PhoneFieldProps = {
  value: string
  onChange: (e: { target: { value: string } }) => void
}

/** The phone number box. Sign-up, "create lecturer" and the profile page all use it. */
export function PhoneField({ value, onChange }: PhoneFieldProps) {
  return (
    <TextField
      label="Phone number"
      name="phone"
      type="tel"
      autoComplete="tel"
      required
      maxLength={20}
      placeholder="e.g. 0771234567"
      value={value}
      onChange={onChange}
    />
  )
}
