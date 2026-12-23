import { TextField } from '../../../components/FormFields'

/** The password rule that people read. */
export const PASSWORD_RULE = '8–72 characters, with at least one letter and one number.'

/** Returns what is wrong with the password, or null when it is fine. */
export function passwordProblem(password: string, confirm: string): string | null {
  if (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
    return `Password must be ${PASSWORD_RULE}`
  if (password !== confirm) return 'The two passwords do not match.'
  return null
}

/** New password and "type it again". */
export function PasswordFields({
  password,
  confirm,
  onPassword,
  onConfirm,
  label = 'Password',
}: {
  password: string
  confirm: string
  onPassword: (v: string) => void
  onConfirm: (v: string) => void
  label?: string
}) {
  return (
    <div className="form-row">
      <TextField
        label={label}
        name="new-password"
        type="password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(e) => onPassword(e.target.value)}
        hint={PASSWORD_RULE}
        maxLength={72}
      />
      <TextField
        label="Confirm password"
        name="confirm-password"
        type="password"
        autoComplete="new-password"
        required
        value={confirm}
        onChange={(e) => onConfirm(e.target.value)}
        maxLength={72}
      />
    </div>
  )
}
