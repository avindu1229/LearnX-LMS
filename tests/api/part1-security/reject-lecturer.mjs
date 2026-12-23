import { check } from '../lib/checks.mjs'
import { Client } from '../lib/client.mjs'
import { admin, anon, run } from '../lib/users.mjs'
import { lecturerDetails } from './sign-up-checks.mjs'

/** The admin rejects a lecturer with a reason, and approves the same person later. */
export async function rejectLecturer() {
  const email = `rejected-${run}@test.local`
  const password = 'Lecturer123'
  const rejected = new Client('rejected lecturer')
  await anon.post('/auth/register/lecturer', {
    fullName: 'Amal Fernando',
    email,
    ...lecturerDetails,
    password,
  })
  const { id } = (await admin.get('/admin/lecturers/pending')).data.find((p) => p.email === email)

  let r = await admin.post(`/admin/users/${id}/status`, { status: 'ACTIVE' })
  check('a waiting lecturer cannot be activated without approval (409)', r.status === 409)
  r = await admin.post(`/admin/lecturers/${id}/reject`, { reason: ' ' })
  check('rejecting without a reason is refused (400)', r.status === 400)
  r = await admin.post(`/admin/lecturers/${id}/reject`, { reason: 'Certificate is missing' })
  check(
    'admin rejects the lecturer and the reason is saved',
    r.status === 200 && r.data.reviewReason === 'Certificate is missing',
  )
  r = await rejected.post('/auth/login', { email, password })
  check(
    'rejected lecturer cannot sign in and sees the reason (403)',
    r.status === 403 && r.data.error.includes('Certificate is missing'),
  )
  r = await admin.post(`/admin/users/${id}/status`, { status: 'ACTIVE' })
  check('SECURITY: a rejected lecturer cannot be reactivated (409)', r.status === 409)
  r = await admin.post(`/admin/lecturers/${id}/reject`, { reason: 'Again' })
  check('a rejected lecturer cannot be rejected twice (409)', r.status === 409)
  r = await admin.post(`/admin/lecturers/${id}/approve`)
  check('admin can still approve a rejected lecturer', r.status === 200 && r.data.status === 'ACTIVE')
  await rejected.login(email, password)
}
