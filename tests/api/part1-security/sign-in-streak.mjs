import { check } from '../lib/checks.mjs'
import { student } from '../lib/users.mjs'

/** Signing in is not learning. This step must run before the student uses a course or the AI tutor. */
export async function signInStreak() {
  const { xp } = (await student.get('/me/engagement')).data
  const { currentStreak, days } = (await student.get('/me/streak?days=7')).data
  check(
    'signing in alone gives no XP and no streak',
    xp === 0 && currentStreak === 0 && days.length === 7 && days.every((d) => d.activities === 0),
    JSON.stringify({ xp, currentStreak, days }),
  )
}
