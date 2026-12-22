import { check } from '../lib/checks.mjs'
import { admin } from '../lib/users.mjs'

/** The admin dashboard, without private data. */
export async function adminDashboard() {
  let r = await admin.get('/dashboard/admin')
  check(
    'admin dashboard: attention list, 7 days of sign-ins, health',
    r.status === 200 &&
      r.data.attention.length === 4 &&
      r.data.signIns.length === 7 &&
      r.data.health.database === 'OK',
  )
  const text = JSON.stringify(r.data)
  check(
    'PRIVACY: admin live feed shows short names only, no emails or keys',
    r.data.live.every((e) => /^\S+( \S\.)?$/.test(e.who)) &&
      !text.includes('@') &&
      !/key|password|hash/i.test(text),
  )
}
