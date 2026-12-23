import { check } from '../lib/checks.mjs'
import { Client } from '../lib/client.mjs'
import { admin, anon, lecturer, run } from '../lib/users.mjs'

/** The super admin creates another admin. The new admin has fewer rights. */
export async function adminAccounts() {
  const email = `admin-${run}@test.local`
  const body = { fullName: 'Second Admin', email, temporaryPassword: 'Temporary123' }
  const second = new Client('second admin')

  check('the admin from .env is a super admin', admin.user.isSuperAdmin === true)
  let r = await anon.post('/admin/admins', body)
  check('SECURITY: a stranger cannot create an admin (401)', r.status === 401)
  r = await lecturer.post('/admin/admins', body)
  check('SECURITY: a lecturer cannot create an admin (403)', r.status === 403)
  r = await admin.post('/admin/admins', body)
  const secondId = r.data.id
  check('super admin creates an admin', r.status === 201 && r.data.role === 'admin' && !r.data.isSuperAdmin)
  r = await admin.post('/admin/admins', { ...body, email: email.toUpperCase() })
  check('the same email cannot be used twice (409)', r.status === 409)

  await second.login(email, 'Temporary123')
  r = await second.get('/admin/stats')
  check('new admin must change the temporary password first (403)', r.status === 403)
  await second.post('/auth/change-password', { currentPassword: 'Temporary123', newPassword: 'MyOwn12345' })
  r = await second.get('/admin/stats')
  check('new admin can work after changing the password', r.status === 200)

  r = await second.post('/admin/admins', { ...body, email: `third-${run}@test.local` })
  check('SECURITY: a normal admin cannot create admins (403)', r.status === 403)
  r = await second.post(`/admin/users/${admin.user.id}/status`, { status: 'SUSPENDED' })
  check('SECURITY: a normal admin cannot suspend the super admin (403)', r.status === 403)
  r = await admin.post(`/admin/users/${admin.user.id}/status`, { status: 'SUSPENDED' })
  check('the super admin cannot suspend their own account (400)', r.status === 400)
  r = await admin.post(`/admin/users/${secondId}/status`, { status: 'SUSPENDED' })
  check('super admin suspends the other admin', r.status === 200)
  r = await second.get('/admin/stats')
  check('the suspended admin is signed out at once (401)', r.status === 401)
}
