import { signUp } from './sign-up.mjs'
import { signInStreak } from './sign-in-streak.mjs'
import { rejectLecturer } from './reject-lecturer.mjs'
import { adminAccounts } from './admin-accounts.mjs'
import { lecturerPassword } from './lecturer-password.mjs'
import { accountsAndSecurity } from './accounts-and-security.mjs'

/** Part 1: sign-up, sign-in and security. The steps must run in this order. */
export async function part1() {
  await signUp()
  await signInStreak()
  await rejectLecturer()
  await adminAccounts()
  await lecturerPassword()
  await accountsAndSecurity()
}
