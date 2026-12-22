import { check, part } from '../lib/checks.mjs'
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  DEMO_PASSWORD,
  admin,
  lecturer,
  lecturer2,
  student,
  student2,
  anon,
  ctx,
  run,
} from '../lib/users.mjs'

/** Students and a lecturer sign up, and the admin approves the lecturer. */
export async function signUp() {
  part('Part 1 · Platform and security (M1)')
  await admin.login(ADMIN_EMAIL, ADMIN_PASSWORD)
  await lecturer.login('lecturer@learnx.local', DEMO_PASSWORD)

  const email = `stu-${run}@test.local`
  let r = await anon.post('/auth/register/student', {
    fullName: 'Kasun Perera',
    email,
    password: 'Student123',
    preferredLanguage: 'SI',
  })
  check(
    'student signs up with Sinhala as learning language',
    r.status === 201 && /^\d{3}[A-Z]$/.test(r.data.studentNumber),
    JSON.stringify(r.data),
  )
  await student.login(email, 'Student123')
  r = await student.get('/profile')
  check('profile shows the learning language', r.data.preferredLanguage === 'SI')
  r = await student.put('/profile', {
    fullName: 'Kasun Perera',
    institution: 'Royal College',
    preferredLanguage: 'BI',
  })
  check(
    'student changes learning language to Singlish',
    r.status === 200 && r.data.preferredLanguage === 'BI',
  )
  r = await student.put('/profile', { fullName: 'Kasun Perera', preferredLanguage: 'FR' })
  check('invalid language is rejected (400)', r.status === 400)

  const email2 = `stu2-${run}@test.local`
  await anon.post('/auth/register/student', {
    fullName: 'Nimali Silva',
    email: email2,
    password: 'Student123',
  })
  await student2.login(email2, 'Student123')

  const lemail = `lec-${run}@test.local`
  r = await anon.post('/auth/register/lecturer', {
    fullName: 'Ruwan Jayasinghe',
    email: lemail,
    lecturerNumber: `L-${run}`,
    department: 'Maths',
    password: 'Lecturer123',
  })
  check('lecturer applies (account pending)', r.status === 201)
  r = await lecturer2.post('/auth/login', { email: lemail, password: 'Lecturer123' })
  check('pending lecturer cannot sign in yet (403)', r.status === 403)
  const pending = (await admin.get('/admin/lecturers/pending')).data.find((p) => p.email === lemail)
  r = await admin.post(`/admin/lecturers/${pending.id}/approve`, {})
  check('admin approves the lecturer', r.status === 200)
  await lecturer2.login(lemail, 'Lecturer123')
  ctx.lecturer2Id = pending.id
}
