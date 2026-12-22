import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { PASSWORD_RULE } from '../shared/PasswordFields'

/** A strong random password the admin can hand to the lecturer. */
export function generatePassword(): string {
  const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
  const digits = '23456789'
  const all = letters + digits
  const bytes = crypto.getRandomValues(new Uint32Array(12))
  const chars = Array.from(bytes, (b) => all[b % all.length])
  chars[0] = letters[bytes[0] % letters.length]
  chars[1] = digits[bytes[1] % digits.length]
  return chars.join('')
}

/** The first password. The lecturer must change it. */
export function TemporaryPassword({
  temporaryPassword,
  setTemporaryPassword,
}: {
  temporaryPassword: string
  setTemporaryPassword: Dispatch<SetStateAction<string>>
}) {
  return (
    <div className="form-row">
      <TextField
        label="Temporary password"
        name="temporaryPassword"
        required
        maxLength={72}
        hint={PASSWORD_RULE}
        value={temporaryPassword}
        onChange={(e) => setTemporaryPassword(e.target.value)}
        autoComplete="off"
      />
      <div className="field" style={{ alignContent: 'start', paddingTop: '1.6rem' }}>
        <Button type="button" variant="secondary" onClick={() => setTemporaryPassword(generatePassword())}>
          Generate new
        </Button>
      </div>
    </div>
  )
}
