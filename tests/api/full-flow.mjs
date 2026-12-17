// LearnX end-to-end API test: walks the whole demo loop, one feature at a time, plus security checks.
// Run against a backend started with SEED_DEMO_DATA=true:   node tests/api/full-flow.mjs
// Env: API_URL (default http://localhost:5296/api), ADMIN_EMAIL, ADMIN_PASSWORD, DEMO_PASSWORD.
import { Client, check, part, summary, makePdf, rand } from './lib.mjs'

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@learnx.local'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'Admin12345'
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'Demo12345'
const run = rand()
const ctx = {}

const admin = new Client('admin')
const lecturer = new Client('lecturer')      // demo lecturer (owns SCI-101, MAT-101)
const lecturer2 = new Client('lecturer2')    // a second lecturer, must NOT see lecturer 1's data
const student = new Client('student')        // a new student who signs up in this run
const student2 = new Client('student2')      // another student, must NOT see student 1's data
const anon = new Client('anonymous')

async function part1() {
  part('Part 1 · Platform and security (M1)')
  await admin.login(ADMIN_EMAIL, ADMIN_PASSWORD)
  await lecturer.login('lecturer@learnx.local', DEMO_PASSWORD)

  const email = `stu-${run}@test.local`
  let r = await anon.post('/auth/register/student', { fullName: 'Kasun Perera', email, password: 'Student123', preferredLanguage: 'SI' })
  check('student signs up with Sinhala as learning language', r.status === 201 && /^\d{3}[A-Z]$/.test(r.data.studentNumber), JSON.stringify(r.data))
  await student.login(email, 'Student123')
  r = await student.get('/profile')
  check('profile shows the learning language', r.data.preferredLanguage === 'SI')
  r = await student.put('/profile', { fullName: 'Kasun Perera', institution: 'Royal College', preferredLanguage: 'BI' })
  check('student changes learning language to Singlish', r.status === 200 && r.data.preferredLanguage === 'BI')
  r = await student.put('/profile', { fullName: 'Kasun Perera', preferredLanguage: 'FR' })
  check('invalid language is rejected (400)', r.status === 400)

  const email2 = `stu2-${run}@test.local`
  await anon.post('/auth/register/student', { fullName: 'Nimali Silva', email: email2, password: 'Student123' })
  await student2.login(email2, 'Student123')

  const lemail = `lec-${run}@test.local`
  r = await anon.post('/auth/register/lecturer', { fullName: 'Ruwan Jayasinghe', email: lemail, lecturerNumber: `L-${run}`, department: 'Maths', password: 'Lecturer123' })
  check('lecturer applies (account pending)', r.status === 201)
  r = await lecturer2.post('/auth/login', { email: lemail, password: 'Lecturer123' })
  check('pending lecturer cannot sign in yet (403)', r.status === 403)
  const pending = (await admin.get('/admin/lecturers/pending')).data.find((p) => p.email === lemail)
  r = await admin.post(`/admin/lecturers/${pending.id}/approve`, {})
  check('admin approves the lecturer', r.status === 200)
  await lecturer2.login(lemail, 'Lecturer123')
  ctx.lecturer2Id = pending.id

  r = await student.get('/profile/security-summary')
  check('security summary works', r.status === 200 && r.data.activeSessions >= 1)
  r = await student.get('/profile/sessions')
  check('sessions list marks this device and hides session ids', r.status === 200 && r.data.some((s) => s.isCurrent) && !JSON.stringify(r.data).includes('"id"'))
  r = await admin.get('/admin/stats')
  check('admin stats include sessions and failed sign-ins', r.status === 200 && typeof r.data.activeSessions === 'number' && typeof r.data.failedLoginsToday === 'number')
  r = await admin.get('/admin/health')
  check('admin system health: database OK', r.status === 200 && r.data.database === 'OK' && r.data.migrationsApplied > 10)
  r = await student.get('/admin/stats')
  check('SECURITY: student cannot open admin stats (403)', r.status === 403)
  r = await anon.get('/profile')
  check('SECURITY: anonymous request is rejected (401)', r.status === 401)
  r = await anon.req('POST', '/auth/login', { email: 'x@y.z', password: 'nope' })
  check('wrong password gives one generic 401 message', r.status === 401)
  const evil = await fetch((process.env.API_URL ?? 'http://localhost:5296/api') + '/auth/logout', { method: 'POST', headers: { origin: 'https://evil.example', cookie: student.cookie } })
  check('SECURITY: cross-site POST is blocked (403)', evil.status === 403)
}

async function part2() {
  part('Part 2 · Courses and content (M2)')
  let r = await admin.post('/admin/subjects', { name: `Physics ${run}`, description: 'O/L Physics' })
  check('admin creates a subject', r.status === 201)
  ctx.subjectId = r.data.id
  r = await admin.post('/admin/subjects', { name: `physics ${run}` })
  check('duplicate subject name is rejected (409)', r.status === 409)

  r = await lecturer.post('/courses', { subjectId: ctx.subjectId, courseCode: `PHY-${run}`, title: 'Grade 11 Physics', description: 'Forces and motion', priceLkr: 2000 })
  check('lecturer creates a course (DRAFT)', r.status === 201 && r.data.status === 'DRAFT' && r.data.isOwner)
  ctx.courseId = r.data.id
  r = await lecturer.post(`/courses/${ctx.courseId}/status`, { status: 'PUBLISHED' })
  check('cannot publish a course with no topics (409)', r.status === 409)
  r = await lecturer.post(`/courses/${ctx.courseId}/topics`, { name: 'Forces' })
  ctx.topic1 = r.data.id
  r = await lecturer.post(`/courses/${ctx.courseId}/topics`, { name: 'Motion' })
  ctx.topic2 = r.data.id
  check('lecturer adds two topics', !!ctx.topic1 && !!ctx.topic2)
  r = await lecturer.put(`/courses/${ctx.courseId}/topics/order`, { topicIds: [ctx.topic2, ctx.topic1] })
  check('lecturer reorders topics', r.status === 204)
  r = await lecturer.get(`/courses/${ctx.courseId}/topics`)
  check('new order is saved', r.data[0].id === ctx.topic2)

  const form = new FormData()
  form.set('topicId', ctx.topic1); form.set('title', 'Newton laws (PDF)'); form.set('language', 'EN'); form.set('publish', 'true')
  form.set('file', makePdf(['Newton first law: an object stays at rest unless a force acts on it.', 'Newton second law: force equals mass times acceleration, F = m a.', 'Newton third law: every action has an equal and opposite reaction.']), 'newton.pdf')
  r = await lecturer.upload(`/courses/${ctx.courseId}/materials`, form)
  check('lecturer uploads a PDF; its text is read for the AI', r.status === 201 && r.data.textStatus === 'INDEXED', JSON.stringify(r.data))
  ctx.pdfMaterial = r.data.id

  const note = new FormData()
  note.set('topicId', ctx.topic2); note.set('title', 'Speed and velocity'); note.set('language', 'BI'); note.set('publish', 'false')
  note.set('text', 'Speed is distance divided by time. Velocity is speed in a given direction. Acceleration is the change of velocity per second.')
  r = await lecturer.upload(`/courses/${ctx.courseId}/materials`, note)
  check('lecturer writes a draft note', r.status === 201 && r.data.status === 'DRAFT' && r.data.kind === 'NOTE')
  ctx.noteMaterial = r.data.id

  const bad = new FormData()
  bad.set('topicId', ctx.topic1); bad.set('title', 'Fake PDF'); bad.set('file', new Blob(['MZ this is an exe']), 'virus.pdf')
  r = await lecturer.upload(`/courses/${ctx.courseId}/materials`, bad)
  check('SECURITY: a file whose content is not a real PDF is rejected (415)', r.status === 415)

  r = await lecturer.post(`/courses/${ctx.courseId}/status`, { status: 'PUBLISHED' })
  check('lecturer publishes the course', r.status === 200 && r.data.status === 'PUBLISHED')

  r = await lecturer2.get(`/courses/${ctx.courseId}`)
  check('SECURITY: another lecturer cannot open this course (404)', r.status === 404)
  r = await lecturer2.post(`/courses/${ctx.courseId}/topics`, { name: 'Hack' })
  check('SECURITY: another lecturer cannot add topics (404)', r.status === 404)
  r = await student.get(`/courses/${ctx.courseId}`)
  check('SECURITY: a student who has not paid cannot open the course (404)', r.status === 404)
  r = await student.get(`/materials/${ctx.pdfMaterial}/download`)
  check('SECURITY: a student who has not paid cannot download the file (404)', r.status === 404)

  // Admin enrols student2 directly (scholarship) — student 1 will pay in Part 6.
  r = await admin.post('/admin/enrollments', { studentId: student2.user.id, courseId: ctx.courseId })
  check('admin enrols a student by hand', r.status === 201)
  r = await student2.get(`/courses/${ctx.courseId}`)
  check('enrolled student opens the course', r.status === 200 && r.data.enrollmentStatus === 'ACTIVE')
  r = await student2.get(`/courses/${ctx.courseId}/materials`)
  check('student sees only PUBLISHED materials', r.status === 200 && r.data.length === 1 && r.data[0].id === ctx.pdfMaterial)
  r = await student2.get(`/materials/${ctx.noteMaterial}`)
  check('SECURITY: student cannot open a draft material (404)', r.status === 404)
  r = await student2.get(`/materials/${ctx.pdfMaterial}/download`)
  check('student downloads the PDF (inline, nosniff)', r.status === 200 && (r.headers.get('content-disposition') ?? '').startsWith('inline') && r.headers.get('x-content-type-options') === 'nosniff')
  r = await student2.post(`/materials/${ctx.pdfMaterial}/complete`)
  check('student marks the material done', r.status === 204)
  r = await student2.get('/me/learning/continue')
  check('continue learning shows it with 100% progress', r.status === 200 && r.data[0]?.materialId === ctx.pdfMaterial && r.data[0].progress === 100)
  r = await lecturer.put(`/materials/${ctx.noteMaterial}`, { title: 'Speed and velocity', topicId: ctx.topic2, language: 'BI', status: 'PUBLISHED' })
  check('lecturer publishes the note later', r.status === 200 && r.data.status === 'PUBLISHED')
  r = await student2.get('/notifications')
  check('student was notified about new material', r.data.items.some((n) => n.message.includes('Speed and velocity')))
  r = await lecturer.get(`/courses/${ctx.courseId}/students`)
  check('lecturer sees the student list (no emails)', r.status === 200 && r.data.total === 1 && !JSON.stringify(r.data).includes('@'))
  r = await student2.get(`/courses/${ctx.courseId}/students`)
  check('SECURITY: a student cannot list classmates (403)', r.status === 403)
  r = await admin.get(`/admin/courses?search=PHY-${run}`)
  check('admin finds the course in all courses', r.status === 200 && r.data.total === 1)
  r = await lecturer.del(`/topics/${ctx.topic1}`)
  check('a topic with materials cannot be deleted (409)', r.status === 409)
}


async function part3() {
  part('Part 3 · AI learning (M2)')
  let r = await student2.post('/ai/conversations', { mode: 'COURSE', courseId: ctx.courseId, language: 'EN' })
  check('student starts an Ask My Course chat', r.status === 201)
  const conv = r.data.id
  r = await student2.post(`/ai/conversations/${conv}/messages`, { content: 'What is Newton second law about force and acceleration?' })
  check('answer comes from the course PDF with sources', r.status === 200 && r.data.assistantMessage.sources.length > 0 && r.data.assistantMessage.sources[0].materialId === ctx.pdfMaterial, JSON.stringify(r.data).slice(0, 300))
  r = await student2.post(`/ai/conversations/${conv}/messages`, { content: 'zzqx unrelated gibberish' })
  check('no match: says it is not in the materials (no sources)', r.status === 200 && r.data.assistantMessage.sources.length === 0 && r.data.assistantMessage.content.includes("couldn't find"))
  r = await student.get(`/ai/conversations/${conv}`)
  check('SECURITY: another student cannot read this chat (404)', r.status === 404)
  r = await admin.get(`/ai/conversations/${conv}`)
  check('SECURITY: even an admin cannot read a student chat (404)', r.status === 404)
  r = await student.post('/ai/conversations', { mode: 'COURSE', courseId: ctx.courseId, language: 'EN' })
  check('SECURITY: a student cannot open an AI chat for a course they are not in (404)', r.status === 404)
  r = await student2.post('/ai/conversations', { mode: 'TUTOR', language: 'SI' })
  r = await student2.post(`/ai/conversations/${r.data.id}/messages`, { content: 'Explain photosynthesis simply' })
  check('AI tutor answers a general question', r.status === 200 && r.data.assistantMessage.content.length > 10)
  r = await student2.get('/ai/usage')
  check('AI usage counts today\'s questions', r.status === 200 && r.data.usedToday >= 3 && r.data.dailyLimit > 0)
  r = await admin.get('/admin/ai/status')
  check('admin AI status shows provider, never the key', r.status === 200 && r.data.provider && !JSON.stringify(r.data).toLowerCase().includes('key'))

  r = await student2.post('/ai/summary', { courseId: ctx.courseId, materialId: ctx.pdfMaterial, length: 'SHORT', language: 'EN' })
  check('AI summary of a material', r.status === 200 && r.data.summary.length > 0 && r.data.cached === false)
  r = await student2.post('/ai/summary', { courseId: ctx.courseId, materialId: ctx.pdfMaterial, length: 'SHORT', language: 'EN' })
  check('the same summary is served from the cache', r.status === 200 && r.data.cached === true)

  r = await student2.post('/ai/practice', { courseId: ctx.courseId, topicId: ctx.topic1, questionType: 'MCQ', difficulty: 'EASY', count: 3, language: 'EN' })
  check('AI practice set is created', r.status === 201 && r.data.questions.length > 0)
  check('SECURITY: practice answers are hidden before checking', r.data.questions.every((q) => q.correctAnswer === null && q.isCorrect === null))
  const set = r.data
  const answers = set.questions.map((q) => q.type === 'MCQ' ? { questionId: q.id, optionId: 2 } : q.type === 'TRUE_FALSE' ? { questionId: q.id, text: 'TRUE' } : { questionId: q.id, text: 'chlorophyll' })
  r = await student2.post(`/ai/practice/${set.id}/check`, { answers })
  check('practice is marked by the server', r.status === 200 && r.data.total === set.questions.length && typeof r.data.score === 'number')
  r = await student2.post(`/ai/practice/${set.id}/check`, { answers })
  check('a practice set can only be checked once (409)', r.status === 409)
  r = await student.get(`/ai/practice/${set.id}`)
  check('SECURITY: another student cannot see this practice set (404)', r.status === 404)

  r = await student2.post('/flashcard-sets/generate', { courseId: ctx.courseId, topicId: ctx.topic1, count: 5, language: 'EN' })
  check('student generates private AI flashcards', r.status === 201 && r.data.visibility === 'PRIVATE' && r.data.cards.length > 0)
  const privateSet = r.data
  r = await student2.post(`/flashcard-sets/${privateSet.id}/review`, { cardId: privateSet.cards[0].id, rating: 'GOOD' })
  check('flashcard review schedules the next date (Leitner)', r.status === 200 && new Date(r.data.nextDueAt) > new Date())
  r = await lecturer.get(`/flashcard-sets/${privateSet.id}`)
  check('SECURITY: lecturer cannot see a student\'s private flashcards (404)', r.status === 404)

  r = await lecturer.post('/flashcard-sets/generate', { courseId: ctx.courseId, topicId: ctx.topic1, count: 5, language: 'EN', title: 'Newton laws cards' })
  check('lecturer AI flashcards start as a DRAFT', r.status === 201 && r.data.status === 'DRAFT' && r.data.visibility === 'SHARED')
  const shared = r.data
  r = await student2.get(`/flashcard-sets/${shared.id}`)
  check('SECURITY: students cannot see unreviewed AI drafts (404)', r.status === 404)
  r = await lecturer.put(`/flashcard-sets/${shared.id}`, { title: 'Newton laws cards', language: 'EN', cards: [...shared.cards.map((c) => ({ id: c.id, front: c.front, back: c.back })), { front: 'F = ?', back: 'm × a' }] })
  check('lecturer reviews and edits the cards', r.status === 200 && r.data.cards.length === shared.cards.length + 1)
  r = await lecturer.post(`/flashcard-sets/${shared.id}/publish`)
  check('lecturer publishes the set', r.status === 200 && r.data.status === 'PUBLISHED')
  r = await student2.get(`/courses/${ctx.courseId}/flashcard-sets`)
  check('student now sees the shared set and their own', r.status === 200 && r.data.some((s) => s.id === shared.id) && r.data.some((s) => s.id === privateSet.id))
  r = await student2.get('/me/flashcards/due')
  check('due cards list for revision', r.status === 200 && r.data.length > 0)
  r = await student2.get(`/topics/${ctx.topic1}/resources?language=EN`)
  check('learning resources for a topic (used by M4)', r.status === 200 && r.data.some((x) => x.kind === 'MATERIAL') && r.data.some((x) => x.kind === 'FLASHCARD_SET'))
}

const parts = { part1, part2, part3 }
const only = process.argv[2]
for (const [name, fn] of Object.entries(parts)) {
  if (only && !only.split(',').includes(name) && !(ctx.ready)) { /* run all parts in order; they depend on each other */ }
  try { await fn() } catch (e) { check(`${name} crashed`, false, e.stack) }
}
process.exit(summary() > 0 ? 1 : 0)
