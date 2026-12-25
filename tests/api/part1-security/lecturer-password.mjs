import { check } from '../lib/checks.mjs'
import { Client } from '../lib/client.mjs'
import { admin, lecturer, run, student } from '../lib/users.mjs'

/** A lecturer cannot sign in, so the admin sets a new temporary password. */
export async function lecturerPassword() {
  const email = `lec-help-${run}@test.local`
  const teacher = new Client('teacher')
  let r = await admin.post('/admin/lecturers', {
    fullName: 'Forgetful Lecturer',
    email,
    phone: '0771112223',
    department: 'Science',
    temporaryPassword: 'FirstPass123',
  })
  const id = r.data.id
  const path = `/admin/lecturers/${id}/temporary-password`
  const body = { temporaryPassword: 'SecondPass123' }
  await teacher.login(email, 'FirstPass123')
  check('the system knows that this account is a lecturer', teacher.user.role === 'lecturer')
  r = await teacher.get('/dashboard/lecturer')
  check('a new lecturer can work at once with the password from the admin', r.status === 200)

  r = await lecturer.post(path, body)
  check('SECURITY: a lecturer cannot set a temporary password (403)', r.status === 403)
  r = await admin.post(path, { temporaryPassword: 'weak' })
  check('a weak temporary password is rejected (400)', r.status === 400)
  r = await admin.post(`/admin/lecturers/${student.user.id}/temporary-password`, body)
  check('only lecturer accounts can be changed here (404)', r.status === 404)

  r = await admin.post(path, body)
  check('admin sets a temporary password for a lecturer', r.status === 204)
  r = await teacher.get('/auth/me')
  check('the lecturer is signed out on old devices (401)', r.status === 401)
  await teacher.login(email, 'SecondPass123')
  check(
    'the lecturer signs in and is only reminded to change the password',
    teacher.user.hasTemporaryPassword === true && teacher.user.mustChangePassword === false,
  )
  r = await teacher.post('/auth/change-password', {
    currentPassword: 'SecondPass123',
    newPassword: 'MyOwnPass123',
  })
  check('the lecturer changes the password later', r.status === 204)
  r = await teacher.get('/auth/me')
  check('the reminder is gone after the change', r.data.hasTemporaryPassword === false)

  await admin.post(`/admin/users/${id}/status`, { status: 'SUSPENDED' })
  r = await admin.post(path, body)
  check('a suspended lecturer gets no new password (409)', r.status === 409)
}
