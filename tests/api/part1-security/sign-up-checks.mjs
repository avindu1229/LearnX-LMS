import { check } from '../lib/checks.mjs'
import { admin, anon, run } from '../lib/users.mjs'

/** The details a lecturer fills in to apply, without the name, email and password. */
export const lecturerDetails = {
  phone: '+94771234567',
  department: 'Maths',
  workplace: 'Royal College',
  qualificationLevel: 'BACHELOR',
  qualification: 'BSc Mathematics, University of Colombo',
  yearsExperience: 5,
  aboutTeaching: 'I taught A/L Combined Maths for five years.',
  profileLink: 'https://example.com/ruwan',
}

/** Wrong or missing details are refused. Only a few checks: sign-up allows 20 requests in a minute. */
export async function signUpChecks() {
  const person = { fullName: 'Test Person', email: `check-${run}@test.local`, password: 'Student123' }
  let r = await anon.post('/auth/register/student', { ...person, phone: '12345' })
  check('student with a wrong phone number is refused (400)', r.status === 400)

  const mistakes = {
    'no phone number': { phone: '' },
    'a very short text about teaching': { aboutTeaching: 'Hi' },
    'SECURITY: a link that runs a script': { profileLink: 'javascript:alert(1)' },
  }
  for (const [name, mistake] of Object.entries(mistakes)) {
    r = await anon.post('/auth/register/lecturer', { ...person, ...lecturerDetails, ...mistake })
    check(`lecturer application refused (400): ${name}`, r.status === 400, String(r.status))
  }

  r = await admin.post('/admin/lecturers', {
    fullName: 'Made By Admin',
    email: `made-${run}@test.local`,
    phone: '0112345678',
    department: 'Science',
    temporaryPassword: 'Temporary123',
  })
  check(
    'admin creates a lecturer, and the lecturer ID is automatic',
    r.status === 201 && /^LEC-\d{4,}$/.test(r.data.lecturerNumber),
  )
}
