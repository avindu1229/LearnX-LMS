import { signUp } from './sign-up.mjs'
import { accountsAndSecurity } from './accounts-and-security.mjs'

/** Part 1: sign-up, sign-in and security. The steps must run in this order. */
export async function part1() {
  await signUp()
  await accountsAndSecurity()
}
