import { check } from '../lib/checks.mjs'
import { BASE } from '../lib/client.mjs'
import { admin, student, anon } from '../lib/users.mjs'

/** Profile, admin numbers, and the checks that keep strangers out. */
export async function accountsAndSecurity() {
  let r = await student.get('/profile/security-summary')
  check('security summary works', r.status === 200 && r.data.activeSessions >= 1)
  r = await student.get('/profile/sessions')
  check(
    'sessions list marks this device and hides session ids',
    r.status === 200 && r.data.some((s) => s.isCurrent) && !JSON.stringify(r.data).includes('"id"'),
  )
  r = await admin.get('/admin/stats')
  check(
    'admin stats include sessions and failed sign-ins',
    r.status === 200 &&
      typeof r.data.activeSessions === 'number' &&
      typeof r.data.failedLoginsToday === 'number',
  )
  r = await admin.get('/admin/health')
  check(
    'admin system health: database OK',
    r.status === 200 && r.data.database === 'OK' && r.data.migrationsApplied > 10,
  )
  r = await student.get('/admin/stats')
  check('SECURITY: student cannot open admin stats (403)', r.status === 403)
  r = await anon.get('/profile')
  check('SECURITY: anonymous request is rejected (401)', r.status === 401)
  r = await anon.req('POST', '/auth/login', { email: 'x@y.z', password: 'nope' })
  check('wrong password gives one generic 401 message', r.status === 401)
  const evil = await fetch(`${BASE}/auth/logout`, {
    method: 'POST',
    headers: { origin: 'https://evil.example', cookie: student.cookie },
  })
  check('SECURITY: cross-site POST is blocked (403)', evil.status === 403)
}
