import { Eye, EyeOff } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { TextField } from '../../../components/FormFields'

/** What PasswordInput needs. */
type PasswordInputProps = {
  showPassword: boolean
  password: string
  setPassword: Dispatch<SetStateAction<string>>
  setShowPassword: Dispatch<SetStateAction<boolean>>
}

/** The password box, with an eye button to show the password. */
export function PasswordInput({ showPassword, password, setPassword, setShowPassword }: PasswordInputProps) {
  return (
    <div className="input-wrap">
      <TextField
        label="Password"
        name="password"
        type={showPassword ? 'text' : 'password'}
        autoComplete="current-password"
        required
        maxLength={200}
        placeholder="Your password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button
        type="button"
        className="peek"
        onClick={() => setShowPassword((s) => !s)}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
      >
        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  )
}
