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
const lecturer = new Client('lecturer') // demo lecturer (owns SCI-101, MAT-101)
const lecturer2 = new Client('lecturer2') // a second lecturer, must NOT see lecturer 1's data
const student = new Client('student') // a new student who signs up in this run
const student2 = new Client('student2') // another student, must NOT see student 1's data
const anon = new Client('anonymous')

async function part1() {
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

  r = await student.get('/profile/security-summary')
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
  const evil = await fetch((process.env.API_URL ?? 'http://localhost:5296/api') + '/auth/logout', {
    method: 'POST',
    headers: { origin: 'https://evil.example', cookie: student.cookie },
  })
  check('SECURITY: cross-site POST is blocked (403)', evil.status === 403)
}

async function part2() {
  part('Part 2 · Courses and content (M2)')
  let r = await admin.post('/admin/subjects', { name: `Physics ${run}`, description: 'O/L Physics' })
  check('admin creates a subject', r.status === 201)
  ctx.subjectId = r.data.id
  r = await admin.post('/admin/subjects', { name: `physics ${run}` })
  check('duplicate subject name is rejected (409)', r.status === 409)

  r = await lecturer.post('/courses', {
    subjectId: ctx.subjectId,
    courseCode: `PHY-${run}`,
    title: 'Grade 11 Physics',
    description: 'Forces and motion',
    priceLkr: 2000,
  })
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
  form.set('topicId', ctx.topic1)
  form.set('title', 'Newton laws (PDF)')
  form.set('language', 'EN')
  form.set('publish', 'true')
  form.set(
    'file',
    makePdf([
      'Newton first law: an object stays at rest unless a force acts on it.',
      'Newton second law: force equals mass times acceleration, F = m a.',
      'Newton third law: every action has an equal and opposite reaction.',
    ]),
    'newton.pdf',
  )
  r = await lecturer.upload(`/courses/${ctx.courseId}/materials`, form)
  check(
    'lecturer uploads a PDF; its text is read for the AI',
    r.status === 201 && r.data.textStatus === 'INDEXED',
    JSON.stringify(r.data),
  )
  ctx.pdfMaterial = r.data.id

  const note = new FormData()
  note.set('topicId', ctx.topic2)
  note.set('title', 'Speed and velocity')
  note.set('language', 'BI')
  note.set('publish', 'false')
  note.set(
    'text',
    'Speed is distance divided by time. Velocity is speed in a given direction. Acceleration is the change of velocity per second.',
  )
  r = await lecturer.upload(`/courses/${ctx.courseId}/materials`, note)
  check(
    'lecturer writes a draft note',
    r.status === 201 && r.data.status === 'DRAFT' && r.data.kind === 'NOTE',
  )
  ctx.noteMaterial = r.data.id

  const bad = new FormData()
  bad.set('topicId', ctx.topic1)
  bad.set('title', 'Fake PDF')
  bad.set('file', new Blob(['MZ this is an exe']), 'virus.pdf')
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
  check(
    'student sees only PUBLISHED materials',
    r.status === 200 && r.data.length === 1 && r.data[0].id === ctx.pdfMaterial,
  )
  r = await student2.get(`/materials/${ctx.noteMaterial}`)
  check('SECURITY: student cannot open a draft material (404)', r.status === 404)
  r = await student2.get(`/materials/${ctx.pdfMaterial}/download`)
  check(
    'student downloads the PDF (inline, nosniff)',
    r.status === 200 &&
      (r.headers.get('content-disposition') ?? '').startsWith('inline') &&
      r.headers.get('x-content-type-options') === 'nosniff',
  )
  r = await student2.post(`/materials/${ctx.pdfMaterial}/complete`)
  check('student marks the material done', r.status === 204)
  r = await student2.get('/me/learning/continue')
  check(
    'continue learning shows it with 100% progress',
    r.status === 200 && r.data[0]?.materialId === ctx.pdfMaterial && r.data[0].progress === 100,
  )
  r = await lecturer.put(`/materials/${ctx.noteMaterial}`, {
    title: 'Speed and velocity',
    topicId: ctx.topic2,
    language: 'BI',
    status: 'PUBLISHED',
  })
  check('lecturer publishes the note later', r.status === 200 && r.data.status === 'PUBLISHED')
  r = await student2.get('/notifications')
  check(
    'student was notified about new material',
    r.data.items.some((n) => n.message.includes('Speed and velocity')),
  )
  r = await lecturer.get(`/courses/${ctx.courseId}/students`)
  check(
    'lecturer sees the student list (no emails)',
    r.status === 200 && r.data.total === 1 && !JSON.stringify(r.data).includes('@'),
  )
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
  r = await student2.post(`/ai/conversations/${conv}/messages`, {
    content: 'What is Newton second law about force and acceleration?',
  })
  check(
    'answer comes from the course PDF with sources',
    r.status === 200 &&
      r.data.assistantMessage.sources.length > 0 &&
      r.data.assistantMessage.sources[0].materialId === ctx.pdfMaterial,
    JSON.stringify(r.data).slice(0, 300),
  )
  r = await student2.post(`/ai/conversations/${conv}/messages`, { content: 'zzqx unrelated gibberish' })
  check(
    'no match: says it is not in the materials (no sources)',
    r.status === 200 &&
      r.data.assistantMessage.sources.length === 0 &&
      r.data.assistantMessage.content.includes("couldn't find"),
  )
  r = await student.get(`/ai/conversations/${conv}`)
  check('SECURITY: another student cannot read this chat (404)', r.status === 404)
  r = await admin.get(`/ai/conversations/${conv}`)
  check('SECURITY: even an admin cannot read a student chat (404)', r.status === 404)
  r = await student.post('/ai/conversations', { mode: 'COURSE', courseId: ctx.courseId, language: 'EN' })
  check('SECURITY: a student cannot open an AI chat for a course they are not in (404)', r.status === 404)
  r = await student2.post('/ai/conversations', { mode: 'TUTOR', language: 'SI' })
  r = await student2.post(`/ai/conversations/${r.data.id}/messages`, {
    content: 'Explain photosynthesis simply',
  })
  check(
    'AI tutor answers a general question',
    r.status === 200 && r.data.assistantMessage.content.length > 10,
  )
  r = await student2.get('/ai/usage')
  check(
    "AI usage counts today's questions",
    r.status === 200 && r.data.usedToday >= 3 && r.data.dailyLimit > 0,
  )
  r = await admin.get('/admin/ai/status')
  check(
    'admin AI status shows provider, never the key',
    r.status === 200 && r.data.provider && !JSON.stringify(r.data).toLowerCase().includes('key'),
  )

  r = await student2.post('/ai/summary', {
    courseId: ctx.courseId,
    materialId: ctx.pdfMaterial,
    length: 'SHORT',
    language: 'EN',
  })
  check('AI summary of a material', r.status === 200 && r.data.summary.length > 0 && r.data.cached === false)
  r = await student2.post('/ai/summary', {
    courseId: ctx.courseId,
    materialId: ctx.pdfMaterial,
    length: 'SHORT',
    language: 'EN',
  })
  check('the same summary is served from the cache', r.status === 200 && r.data.cached === true)

  r = await student2.post('/ai/practice', {
    courseId: ctx.courseId,
    topicId: ctx.topic1,
    questionType: 'MCQ',
    difficulty: 'EASY',
    count: 3,
    language: 'EN',
  })
  check('AI practice set is created', r.status === 201 && r.data.questions.length > 0)
  check(
    'SECURITY: practice answers are hidden before checking',
    r.data.questions.every((q) => q.correctAnswer === null && q.isCorrect === null),
  )
  const set = r.data
  const answers = set.questions.map((q) =>
    q.type === 'MCQ'
      ? { questionId: q.id, optionId: 2 }
      : q.type === 'TRUE_FALSE'
        ? { questionId: q.id, text: 'TRUE' }
        : { questionId: q.id, text: 'chlorophyll' },
  )
  r = await student2.post(`/ai/practice/${set.id}/check`, { answers })
  check(
    'practice is marked by the server',
    r.status === 200 && r.data.total === set.questions.length && typeof r.data.score === 'number',
  )
  r = await student2.post(`/ai/practice/${set.id}/check`, { answers })
  check('a practice set can only be checked once (409)', r.status === 409)
  r = await student.get(`/ai/practice/${set.id}`)
  check('SECURITY: another student cannot see this practice set (404)', r.status === 404)

  r = await student2.post('/flashcard-sets/generate', {
    courseId: ctx.courseId,
    topicId: ctx.topic1,
    count: 5,
    language: 'EN',
  })
  check(
    'student generates private AI flashcards',
    r.status === 201 && r.data.visibility === 'PRIVATE' && r.data.cards.length > 0,
  )
  const privateSet = r.data
  r = await student2.post(`/flashcard-sets/${privateSet.id}/review`, {
    cardId: privateSet.cards[0].id,
    rating: 'GOOD',
  })
  check(
    'flashcard review schedules the next date (Leitner)',
    r.status === 200 && new Date(r.data.nextDueAt) > new Date(),
  )
  r = await lecturer.get(`/flashcard-sets/${privateSet.id}`)
  check("SECURITY: lecturer cannot see a student's private flashcards (404)", r.status === 404)

  r = await lecturer.post('/flashcard-sets/generate', {
    courseId: ctx.courseId,
    topicId: ctx.topic1,
    count: 5,
    language: 'EN',
    title: 'Newton laws cards',
  })
  check(
    'lecturer AI flashcards start as a DRAFT',
    r.status === 201 && r.data.status === 'DRAFT' && r.data.visibility === 'SHARED',
  )
  const shared = r.data
  r = await student2.get(`/flashcard-sets/${shared.id}`)
  check('SECURITY: students cannot see unreviewed AI drafts (404)', r.status === 404)
  r = await lecturer.put(`/flashcard-sets/${shared.id}`, {
    title: 'Newton laws cards',
    language: 'EN',
    cards: [
      ...shared.cards.map((c) => ({ id: c.id, front: c.front, back: c.back })),
      { front: 'F = ?', back: 'm × a' },
    ],
  })
  check(
    'lecturer reviews and edits the cards',
    r.status === 200 && r.data.cards.length === shared.cards.length + 1,
  )
  r = await lecturer.post(`/flashcard-sets/${shared.id}/publish`)
  check('lecturer publishes the set', r.status === 200 && r.data.status === 'PUBLISHED')
  r = await student2.get(`/courses/${ctx.courseId}/flashcard-sets`)
  check(
    'student now sees the shared set and their own',
    r.status === 200 && r.data.some((s) => s.id === shared.id) && r.data.some((s) => s.id === privateSet.id),
  )
  r = await student2.get('/me/flashcards/due')
  check('due cards list for revision', r.status === 200 && r.data.length > 0)
  r = await student2.get(`/topics/${ctx.topic1}/resources?language=EN`)
  check(
    'learning resources for a topic (used by M4)',
    r.status === 200 &&
      r.data.some((x) => x.kind === 'MATERIAL') &&
      r.data.some((x) => x.kind === 'FLASHCARD_SET'),
  )
}

async function part4() {
  part('Part 4 · Question bank, exams, marking and results (M3)')
  const c = ctx.courseId
  const q = (body) =>
    lecturer.post(`/courses/${c}/questions`, {
      topicId: ctx.topic1,
      difficulty: 'EASY',
      language: 'EN',
      ...body,
    })
  let r = await q({
    type: 'MCQ',
    marks: 2,
    text: 'Which law says F = m × a?',
    options: [
      { text: 'First law', isCorrect: false },
      { text: 'Second law', isCorrect: true },
      { text: 'Third law', isCorrect: false },
    ],
  })
  check(
    'lecturer adds an MCQ question (DRAFT)',
    r.status === 201 && r.data.status === 'DRAFT' && r.data.options.length === 3,
    JSON.stringify(r.data),
  )
  const mcq = r.data
  r = await q({
    type: 'TRUE_FALSE',
    marks: 1,
    text: 'Every action has an equal and opposite reaction.',
    correctAnswer: 'TRUE',
  })
  const tf = r.data
  r = await q({
    type: 'FILL_BLANK',
    marks: 1,
    text: 'The unit of force is the ____.',
    acceptedAnswers: ['newton', 'N'],
  })
  const fb = r.data
  r = await q({
    type: 'SHORT_ANSWER',
    marks: 3,
    text: 'Explain inertia with an example.',
    modelAnswer:
      'Objects keep their state of motion unless a force acts. Example: passengers lurch forward when a bus brakes.',
  })
  check(
    'true/false, fill-the-blank and short-answer questions are added',
    tf?.id && fb?.id && r.status === 201,
  )
  const sa = r.data
  r = await q({
    type: 'MCQ',
    marks: 1,
    text: 'Bad question',
    options: [
      { text: 'A', isCorrect: true },
      { text: 'B', isCorrect: true },
    ],
  })
  check('an MCQ with two correct answers is rejected (400)', r.status === 400)
  r = await lecturer2.get(`/courses/${c}/questions`)
  check('SECURITY: another lecturer cannot see this question bank (404)', r.status === 404)
  r = await student2.get(`/courses/${c}/questions`)
  check('SECURITY: students cannot open the question bank (403)', r.status === 403)
  r = await lecturer.post(`/courses/${c}/questions/ai-generate`, {
    topicId: ctx.topic1,
    difficulty: 'MEDIUM',
    count: 3,
    language: 'EN',
  })
  check(
    'AI drafts questions, all saved as DRAFT for review',
    r.status === 201 &&
      r.data.questions.length > 0 &&
      r.data.questions.every((x) => x.status === 'DRAFT' && x.source === 'AI'),
    JSON.stringify(r.data).slice(0, 300),
  )
  const aiDraft = r.data.questions?.[0]
  r = await lecturer.post(`/courses/${c}/questions/bulk-status`, {
    questionIds: [mcq.id, tf.id, fb.id, sa.id],
    status: 'APPROVED',
  })
  check('lecturer approves the four questions', r.status === 200 && r.data.updated === 4)
  r = await lecturer.put(`/questions/${tf.id}`, {
    topicId: ctx.topic1,
    type: 'TRUE_FALSE',
    difficulty: 'EASY',
    marks: 1,
    language: 'EN',
    text: 'Every action has an equal and opposite reaction (Newton 3).',
    correctAnswer: 'TRUE',
  })
  check(
    'editing keeps a version and sends the question back to DRAFT',
    r.status === 200 && r.data.version === 2 && r.data.status === 'DRAFT',
  )
  await lecturer.post(`/questions/${tf.id}/status`, { status: 'APPROVED' })
  r = await lecturer.get(`/questions/${tf.id}/versions`)
  check('version history is kept', r.status === 200 && r.data.length === 1)

  r = await lecturer.post(`/courses/${c}/exams`, {
    title: 'Quiz 1: Newton laws',
    examType: 'QUIZ',
    durationMinutes: 1,
    allowedAttempts: 1,
    shuffleQuestions: true,
    shuffleOptions: true,
    passPercentage: 50,
    instructions: 'Answer all questions.',
  })
  check('lecturer creates an exam (DRAFT)', r.status === 201 && r.data.status === 'DRAFT')
  const exam = r.data
  if (aiDraft) {
    r = await lecturer.put(`/exams/${exam.id}/questions`, { questions: [{ questionId: aiDraft.id }] })
    check('a DRAFT (unreviewed) question cannot go into an exam (400)', r.status === 400)
  }
  r = await lecturer.put(`/exams/${exam.id}/questions`, {
    questions: [mcq, tf, fb, sa].map((x) => ({ questionId: x.id })),
  })
  check(
    'approved questions are added; total marks = 7',
    r.status === 200 && r.data.questionCount === 4 && Number(r.data.totalMarks) === 7,
    JSON.stringify(r.data),
  )
  r = await lecturer.post(`/exams/${exam.id}/questions/suggest`, {
    count: 3,
    distribution: { EASY: 100, MEDIUM: 0, HARD: 0 },
  })
  check(
    'auto-pick suggests approved questions by difficulty',
    r.status === 200 && r.data.questions.length === 3,
  )
  r = await lecturer.post(`/exams/${exam.id}/schedule`, {
    startsAt: new Date(Date.now() - 60000).toISOString(),
    endsAt: new Date(Date.now() + 600000).toISOString(),
  })
  check('scheduling in the past is rejected (400)', r.status === 400)
  r = await lecturer.post(`/exams/${exam.id}/schedule`, {
    startsAt: new Date(Date.now() + 3000).toISOString(),
    endsAt: new Date(Date.now() + 600000).toISOString(),
  })
  check(
    'exam is scheduled (UPCOMING)',
    r.status === 200 && r.data.status === 'SCHEDULED' && r.data.phase === 'UPCOMING',
    JSON.stringify(r.data),
  )
  r = await lecturer.put(`/exams/${exam.id}`, {
    title: 'Changed',
    examType: 'QUIZ',
    durationMinutes: 5,
    allowedAttempts: 1,
    shuffleQuestions: false,
    shuffleOptions: false,
  })
  check('a scheduled exam cannot be edited (409)', r.status === 409)
  r = await student2.get('/me/exams')
  check(
    'enrolled student sees the upcoming exam',
    r.status === 200 && r.data.some((e) => e.id === exam.id && e.phase === 'UPCOMING' && !e.canStart),
  )
  r = await student2.post(`/exams/${exam.id}/attempts`)
  check('cannot start before the exam opens (409)', r.status === 409)
  r = await student.get(`/me/exams/${exam.id}`)
  check('SECURITY: a student not in the course cannot see the exam (404)', r.status === 404)
  r = await student2.get('/notifications')
  check(
    'students are notified that the exam was scheduled',
    JSON.stringify(r.data).includes('Exam scheduled'),
  )

  await new Promise((res) => setTimeout(res, 3500))
  r = await student2.post(`/exams/${exam.id}/attempts`)
  check(
    'student starts the exam when it opens (201)',
    r.status === 201 && r.data.questions.length === 4,
    JSON.stringify(r.data),
  )
  const attempt = r.data
  const text = JSON.stringify(attempt)
  check(
    'SECURITY: no correct answers are sent to the exam page',
    !/isCorrect|correctAnswer|acceptedAnswers|modelAnswer|explanation/.test(text),
  )
  check(
    'server timer: expiresAt = start + 1 minute',
    Math.abs(new Date(attempt.expiresAt) - new Date(attempt.startedAt) - 60000) < 2000,
  )
  r = await student2.post(`/exams/${exam.id}/attempts`)
  check('starting again resumes the same attempt (200)', r.status === 200 && r.data.id === attempt.id)
  r = await student.get(`/attempts/${attempt.id}`)
  check('SECURITY: another student cannot open this attempt (404)', r.status === 404)

  const correctOption = mcq.options.find((o) => o.isCorrect).id
  r = await student2.put(`/attempts/${attempt.id}/answers/${mcq.id}`, { optionId: 999999 })
  check('an option from another question is rejected (400)', r.status === 400)
  r = await student2.put(`/attempts/${attempt.id}/answers/${mcq.id}`, {
    optionId: mcq.options.find((o) => !o.isCorrect).id,
  })
  r = await student2.put(`/attempts/${attempt.id}/answers/${mcq.id}`, { optionId: correctOption })
  check('autosave works (answer changed once)', r.status === 200 && r.data.savedAt)
  await student2.put(`/attempts/${attempt.id}/answers/${tf.id}`, { text: 'FALSE', flagged: true })
  await student2.put(`/attempts/${attempt.id}/answers/${fb.id}`, { text: '  Newton. ' })
  await student2.put(`/attempts/${attempt.id}/answers/${sa.id}`, {
    text: 'Inertia means a body keeps moving or stays still unless a force acts, like a passenger in a braking bus.',
  })
  r = await student2.post(`/attempts/${attempt.id}/events`, {
    events: [
      { type: 'VIEW', questionId: mcq.id },
      { type: 'FOCUS_LOST' },
      { type: 'FOCUS_BACK' },
      { type: 'SUBMIT' },
    ],
  })
  check('browser events are recorded (only allowed types)', r.status === 204)
  r = await student2.get(`/attempts/${attempt.id}`)
  check(
    'reloading the exam keeps saved answers and flags',
    r.data.questions.find((x) => x.questionId === tf.id).flagged === true &&
      r.data.questions.find((x) => x.questionId === mcq.id).answer?.optionId === correctOption,
  )
  r = await student2.post(`/attempts/${attempt.id}/submit`)
  check('student submits the exam', r.status === 200 && r.data.status === 'SUBMITTED')
  r = await student2.put(`/attempts/${attempt.id}/answers/${mcq.id}`, { optionId: correctOption })
  check(
    'answers cannot change after submitting (409 attempt_closed)',
    r.status === 409 && r.data.code === 'attempt_closed',
  )
  r = await student2.post(`/exams/${exam.id}/attempts`)
  check('no attempts left (409)', r.status === 409)
  r = await student2.get('/me/results')
  check(
    'SECURITY: result is hidden until released',
    r.status === 200 && !r.data.some((x) => x.examId === exam.id),
  )

  r = await lecturer.get(`/exams/${exam.id}/attempts`)
  const row = r.data?.find((x) => x.attemptId === attempt.id)
  check(
    'lecturer sees the attempt: auto score 3, one answer to mark',
    r.status === 200 && Number(row?.autoScore) === 3 && row?.pendingManual === 1,
    JSON.stringify(r.data),
  )
  r = await lecturer.get(`/attempts/${attempt.id}/marking`)
  check(
    'marking view shows the model answer and the student answer',
    r.status === 200 && r.data.answers.some((a) => a.modelAnswer && a.studentAnswer),
  )
  r = await lecturer.post(`/exams/${exam.id}/results/verify`, {})
  check(
    'cannot verify while marking is pending (skipped)',
    r.status === 200 && r.data.verified === 0 && r.data.skipped === 1,
  )
  r = await lecturer.put(`/attempts/${attempt.id}/marks`, { marks: [{ questionId: sa.id, marksAwarded: 5 }] })
  check('marks above the maximum are rejected (400)', r.status === 400)
  r = await lecturer2.put(`/attempts/${attempt.id}/marks`, {
    marks: [{ questionId: sa.id, marksAwarded: 2 }],
  })
  check('SECURITY: another lecturer cannot mark this attempt (404)', r.status === 404)
  r = await lecturer.put(`/attempts/${attempt.id}/marks`, {
    marks: [{ questionId: sa.id, marksAwarded: 2, feedback: 'Good example; define inertia more clearly.' }],
    overallFeedback: 'Well done.',
  })
  check(
    'lecturer marks the written answer: score 5 / 7',
    r.status === 200 && Number(r.data.score) === 5 && Number(r.data.totalMarks) === 7,
    JSON.stringify(r.data),
  )
  r = await lecturer.post(`/exams/${exam.id}/results/verify`, {})
  check('result verified', r.data.verified === 1)
  r = await lecturer.post(`/exams/${exam.id}/results/release`, {})
  check('result released', r.data.released === 1)
  r = await student2.get('/me/results')
  const mine = r.data.find((x) => x.examId === exam.id)
  check(
    'student sees the released result (71.43%, passed)',
    Number(mine?.percentage) === 71.43 && mine?.passed === true,
    JSON.stringify(r.data),
  )
  r = await student2.get(`/me/results/${mine.id}`)
  check(
    'result detail shows correct answers and feedback after release',
    r.status === 200 &&
      r.data.questions.length === 4 &&
      r.data.questions.some((x) => x.correctAnswer) &&
      r.data.feedback === 'Well done.',
  )
  r = await student.get(`/me/results/${mine.id}`)
  check('SECURITY: another student cannot open this result (404)', r.status === 404)
  r = await lecturer.put(`/attempts/${attempt.id}/marks`, { marks: [{ questionId: sa.id, marksAwarded: 3 }] })
  check('marks cannot change after release (409)', r.status === 409)
  r = await lecturer.get(`/exams/${exam.id}/integrity`)
  check(
    'integrity report lists the attempt (never says cheated)',
    r.status === 200 &&
      r.data[0].focusLosses === 1 &&
      !JSON.stringify(r.data).toLowerCase().includes('cheat'),
  )
  r = await lecturer.get(`/exams/${exam.id}/results`)
  check(
    'exam statistics',
    r.status === 200 && r.data.stats.submitted === 1 && Number(r.data.stats.passRate) === 100,
  )
  r = await student2.get('/notifications')
  check('student is notified that the result is ready', JSON.stringify(r.data).includes('Result released'))

  r = await lecturer.post(`/courses/${c}/exams`, {
    title: 'Midterm',
    examType: 'MIDTERM',
    durationMinutes: 30,
    allowedAttempts: 1,
    shuffleQuestions: false,
    shuffleOptions: false,
  })
  const mid = r.data
  await lecturer.put(`/exams/${mid.id}/questions`, { questions: [{ questionId: mcq.id, marks: 5 }] })
  const tomorrow = Date.now() + 86400000
  r = await lecturer.post(`/exams/${mid.id}/schedule`, {
    startsAt: new Date(tomorrow).toISOString(),
    endsAt: new Date(tomorrow + 600000).toISOString(),
  })
  check('window shorter than the duration is rejected (400)', r.status === 400)
  r = await lecturer.post(`/exams/${mid.id}/schedule`, {
    startsAt: new Date(tomorrow).toISOString(),
    endsAt: new Date(tomorrow + 3600000).toISOString(),
  })
  r = await lecturer.post(`/exams/${mid.id}/unschedule`)
  check('lecturer can unschedule before it starts', r.status === 200 && r.data.status === 'DRAFT')
  await lecturer.post(`/exams/${mid.id}/schedule`, {
    startsAt: new Date(tomorrow).toISOString(),
    endsAt: new Date(tomorrow + 3600000).toISOString(),
  })
  r = await lecturer.post(`/exams/${mid.id}/cancel`, { reason: 'Moved to next week' })
  check(
    'lecturer cancels an exam; students see the reason',
    r.status === 200 &&
      r.data.status === 'CANCELLED' &&
      (await student2.get('/me/exams')).data.some(
        (e) => e.id === mid.id && e.cancelReason === 'Moved to next week',
      ),
  )
  r = await lecturer.post(`/courses/${c}/exams`, {
    title: 'Scratch',
    examType: 'MOCK',
    durationMinutes: 10,
    allowedAttempts: 2,
    shuffleQuestions: false,
    shuffleOptions: false,
  })
  r = await lecturer.del(`/exams/${r.data.id}`)
  check('a draft exam can be deleted', r.status === 204)
  ctx.exam = exam
  ctx.questions = { mcq, tf, fb, sa }
}

async function part5() {
  part('Part 5 · Analytics, recommendations, study plans and readiness (M4)')
  const c = ctx.courseId
  // A second released exam on topic 2 where student2 does badly, so topic 2 becomes WEAK.
  const mk = async (body) =>
    (
      await lecturer.post(`/courses/${c}/questions`, {
        topicId: ctx.topic2,
        difficulty: 'MEDIUM',
        language: 'EN',
        marks: 2,
        ...body,
      })
    ).data
  const q1 = await mk({
    type: 'MCQ',
    text: 'Momentum is mass times ...',
    options: [
      { text: 'velocity', isCorrect: true },
      { text: 'time', isCorrect: false },
    ],
  })
  const q2 = await mk({ type: 'TRUE_FALSE', text: 'Momentum is a scalar.', correctAnswer: 'FALSE' })
  await lecturer.post(`/courses/${c}/questions/bulk-status`, {
    questionIds: [q1.id, q2.id],
    status: 'APPROVED',
  })
  let r = await lecturer.post(`/courses/${c}/exams`, {
    title: 'Quiz 2: Momentum',
    examType: 'QUIZ',
    durationMinutes: 5,
    allowedAttempts: 1,
    shuffleQuestions: false,
    shuffleOptions: false,
    passPercentage: 50,
  })
  const quiz2 = r.data
  await lecturer.put(`/exams/${quiz2.id}/questions`, {
    questions: [{ questionId: q1.id }, { questionId: q2.id }],
  })
  await lecturer.post(`/exams/${quiz2.id}/schedule`, {
    startsAt: new Date(Date.now() + 2500).toISOString(),
    endsAt: new Date(Date.now() + 900000).toISOString(),
  })
  // An upcoming exam in 3 days on topic 2 (for readiness, plan and HIGH priority).
  r = await lecturer.post(`/courses/${c}/exams`, {
    title: 'Term test',
    examType: 'MIDTERM',
    durationMinutes: 60,
    allowedAttempts: 1,
    shuffleQuestions: true,
    shuffleOptions: true,
    passPercentage: 50,
  })
  const term = r.data
  await lecturer.put(`/exams/${term.id}/questions`, {
    questions: [{ questionId: q1.id }, { questionId: ctx.questions.mcq.id }],
  })
  const in3 = Date.now() + 3 * 86400000
  await lecturer.post(`/exams/${term.id}/schedule`, {
    startsAt: new Date(in3).toISOString(),
    endsAt: new Date(in3 + 7200000).toISOString(),
  })
  await new Promise((res) => setTimeout(res, 3000))
  const att = (await student2.post(`/exams/${quiz2.id}/attempts`)).data
  await student2.put(`/attempts/${att.id}/answers/${q1.id}`, {
    optionId: q1.options.find((o) => !o.isCorrect).id,
  })
  await student2.put(`/attempts/${att.id}/answers/${q2.id}`, { text: 'TRUE' })
  await student2.post(`/attempts/${att.id}/submit`)
  await lecturer.post(`/exams/${quiz2.id}/results/verify`, {})
  r = await lecturer.post(`/exams/${quiz2.id}/results/release`, {})
  check('second exam (all objective) is marked, verified and released', r.data?.released === 1)

  r = await student2.get('/me/performance')
  check(
    'performance: 2 results, trend DECLINING (71% then 0%)',
    r.status === 200 && r.data.assessmentCount === 2 && r.data.trend === 'DECLINING',
    JSON.stringify(r.data),
  )
  r = await student2.get(`/me/topics?courseId=${c}`)
  check(
    'topics are ranked weakest first: topic 2 WEAK, topic 1 GOOD',
    r.status === 200 &&
      r.data[0].topicId === ctx.topic2 &&
      r.data[0].status === 'WEAK' &&
      r.data[1].status === 'GOOD',
    JSON.stringify(r.data),
  )
  r = await student2.get(`/me/topics/${ctx.topic2}`)
  check(
    'topic detail: mistakes, by difficulty and study resources',
    r.status === 200 &&
      r.data.recentMistakes.length === 2 &&
      r.data.byDifficulty.length > 0 &&
      Array.isArray(r.data.resources),
  )
  r = await student.get(`/me/topics/${ctx.topic2}`)
  check('SECURITY: a student not in the course cannot open topic analytics (404)', r.status === 404)
  r = await student.get('/me/performance')
  check(
    'a new student simply has no data yet (no errors)',
    r.status === 200 && r.data.assessmentCount === 0 && r.data.trend === 'NOT_ENOUGH_DATA',
  )

  r = await student2.get('/me/recommendations')
  const revise = r.data?.find((x) => x.topicId === ctx.topic2 && x.type === 'REVISE')
  check(
    'recommendation to revise the weak topic, HIGH priority (exam soon)',
    r.status === 200 && revise?.priority === 'HIGH',
    JSON.stringify(r.data),
  )
  r = await student2.get('/me/next-action')
  check(
    '"What should I study now?" points to the weak topic',
    r.status === 200 && r.data.action?.topicId === ctx.topic2 && r.data.action.steps.length === 4,
  )
  r = await student.post(`/me/recommendations/${revise.id}/status`, { status: 'DONE' })
  check('SECURITY: another student cannot change this recommendation (404)', r.status === 404)
  r = await student2.post(`/me/recommendations/${revise.id}/status`, { status: 'DONE' })
  check('student marks a recommendation as done', r.status === 200 && r.data.status === 'DONE')
  r = await student2.post(`/me/recommendations/${revise.id}/status`, { status: 'DONE' })
  check('a closed recommendation cannot change again (409)', r.status === 409)

  r = await student2.post('/me/study-plan', { examId: term.id, days: 7, minutesPerDay: 60, useAi: false })
  const plan = r.data
  check(
    'study plan for the term test: weak topic first, mock exam the day before',
    r.status === 201 &&
      plan.items.some((i) => i.activityType === 'MOCK_EXAM') &&
      plan.items[0].topicId === ctx.topic2,
    JSON.stringify(r.data).slice(0, 400),
  )
  r = await student2.put(`/me/study-plan/items/${plan.items[0].id}`, { status: 'DONE' })
  check('student ticks a plan task as done', r.status === 200 && r.data.items[0].status === 'DONE')
  r = await student.put(`/me/study-plan/items/${plan.items[0].id}`, { status: 'DONE' })
  check('SECURITY: another student cannot touch this plan (404)', r.status === 404)
  r = await student2.post('/me/study-plan', { courseId: c, days: 30, minutesPerDay: 60, useAi: false })
  check('plan length is limited (400)', r.status === 400)
  r = await student2.get(`/me/exam-readiness/${term.id}`)
  check(
    'exam readiness is a number 0-100 with a level and advice',
    r.status === 200 &&
      r.data.readiness >= 0 &&
      r.data.readiness <= 100 &&
      ['NOT_READY', 'ALMOST_READY', 'READY'].includes(r.data.level) &&
      r.data.advice.length > 0,
    JSON.stringify(r.data).slice(0, 300),
  )
  r = await student.get(`/me/exam-readiness/${term.id}`)
  check('SECURITY: readiness for an exam outside your courses (404)', r.status === 404)
  r = await student2.post('/me/assistant', { question: 'How am I doing and what should I focus on?' })
  check(
    "AI assistant answers about the student's own results",
    r.status === 200 && r.data.answer.length > 0 && r.data.basedOn.length > 0,
  )

  r = await lecturer.get(`/lecturer/courses/${c}/analytics`)
  check(
    'class analytics: average, distribution, weakest topics',
    r.status === 200 &&
      r.data.assessedCount >= 1 &&
      r.data.distribution.length === 4 &&
      r.data.weakestTopics.length > 0,
    JSON.stringify(r.data).slice(0, 300),
  )
  r = await lecturer.get(`/lecturer/courses/${c}/heatmap`)
  const row = r.data?.students?.find((s) => s.fullName === 'Nimali Silva')
  check(
    'heatmap shows each student per topic (no emails)',
    r.status === 200 && row?.cells.some((x) => x.status === 'WEAK') && !JSON.stringify(r.data).includes('@'),
  )
  r = await lecturer.get(`/lecturer/courses/${c}/questions`)
  check(
    'question statistics per question',
    r.status === 200 && r.data.length >= 4 && typeof r.data[0].correctRate === 'number',
  )
  r = await lecturer.get(`/lecturer/courses/${c}/students`)
  check(
    'student list with weak topic counts, weakest first',
    r.status === 200 && r.data.some((s) => s.weakTopics >= 1),
  )
  r = await lecturer.get(`/lecturer/students/${student2.user.id}/insight?courseId=${c}`)
  check(
    "lecturer opens one student's insight",
    r.status === 200 && r.data.topics.length === 2 && r.data.performance.assessmentCount === 2,
  )
  r = await lecturer.get(`/lecturer/students/${student.user.id}/insight?courseId=${c}`)
  check('SECURITY: insight for a student not in the course (404)', r.status === 404)
  r = await lecturer2.get(`/lecturer/courses/${c}/analytics`)
  check('SECURITY: another lecturer cannot see this class (404)', r.status === 404)
  r = await student2.get(`/lecturer/courses/${c}/analytics`)
  check('SECURITY: students cannot open class analytics (403)', r.status === 403)
  r = await lecturer.get('/lecturer/overview')
  check(
    'lecturer overview lists courses with struggling students',
    r.status === 200 && r.data.some((x) => x.courseId === c && x.strugglingStudents >= 1),
  )

  r = await admin.put('/admin/analytics/settings', {
    weakMax: 49,
    needsImprovementMax: 69,
    goodMax: 84,
    readinessWeights: { topic: 0.5, recent: 0.5, practice: 0.5, weakPenalty: 5 },
  })
  check('settings: weights that do not add up to 1 are rejected (400)', r.status === 400)
  r = await admin.put('/admin/analytics/settings', {
    weakMax: 49,
    needsImprovementMax: 69,
    goodMax: 84,
    readinessWeights: { topic: 0.5, recent: 0.3, practice: 0.2, weakPenalty: 5 },
  })
  check('admin saves analytics settings', r.status === 200 && r.data.weakMax === 49)
  r = await admin.post('/admin/analytics/recalculate')
  check('admin recalculates recommendations', r.status === 200 && r.data.students >= 1)
  ctx.termExam = term
}

async function part6() {
  part('Part 6 · Notifications, announcements, XP and badges, course payments (M5)')
  const c = ctx.courseId
  let r = await student2.get('/notifications?category=RESULT')
  check(
    'notifications have categories and can be filtered',
    r.status === 200 && r.data.items.length > 0 && r.data.items.every((n) => n.category === 'RESULT'),
  )
  const resultNote = r.data.items[0]
  r = await student2.get('/notifications/unread-count')
  check('unread count for the bell', r.status === 200 && r.data.unread > 0)
  r = await student.del(`/notifications/${resultNote.id}`)
  check("SECURITY: cannot delete someone else's notification (404)", r.status === 404)
  r = await student2.del(`/notifications/${resultNote.id}`)
  check('owner deletes a notification', r.status === 204)
  r = await student2.post('/notifications/read-all', { category: 'EXAM' })
  check(
    'mark one category as read',
    r.status === 204 &&
      (await student2.get('/notifications?category=EXAM&unreadOnly=true')).data.items.length === 0,
  )
  r = await student2.get('/notifications/preferences')
  check(
    'preferences: SECURITY is always on (locked)',
    r.status === 200 && r.data.find((p) => p.category === 'SECURITY').locked === true,
  )
  r = await student2.put('/notifications/preferences', {
    preferences: [
      { category: 'ANNOUNCEMENT', inAppEnabled: false, emailEnabled: false },
      { category: 'SECURITY', inAppEnabled: false, emailEnabled: false },
    ],
  })
  check(
    'student turns off announcement notifications (SECURITY stays on)',
    r.status === 200 &&
      r.data.find((p) => p.category === 'ANNOUNCEMENT').inAppEnabled === false &&
      r.data.find((p) => p.category === 'SECURITY').inAppEnabled === true,
  )

  r = await lecturer.post('/announcements', {
    courseId: c,
    title: 'Lab session moved',
    content: 'The Thursday lab moves to Friday 2 pm.',
    priority: 'IMPORTANT',
    sendEmail: false,
  })
  check('lecturer posts a course announcement', r.status === 201 && r.data.canEdit === true)
  const ann = r.data
  r = await lecturer2.post('/announcements', {
    courseId: c,
    title: 'Hack',
    content: 'Not my course',
    priority: 'NORMAL',
    sendEmail: false,
  })
  check("SECURITY: a lecturer cannot post to another lecturer's course (404)", r.status === 404)
  r = await lecturer.post('/announcements', {
    title: 'Everyone',
    content: 'Platform message',
    priority: 'NORMAL',
    sendEmail: false,
  })
  check('only admins post to the whole platform (400 for lecturers)', r.status === 400)
  r = await admin.post('/announcements', {
    title: 'Holiday notice',
    content: 'LearnX will be in maintenance on Sunday morning.',
    priority: 'NORMAL',
    sendEmail: false,
  })
  check('admin posts a platform announcement', r.status === 201 && r.data.courseId === null)
  const platform = r.data
  r = await student2.get('/announcements')
  check(
    'enrolled student sees the course and platform announcements',
    r.status === 200 &&
      r.data.items.some((a) => a.id === ann.id) &&
      r.data.items.some((a) => a.id === platform.id),
  )
  r = await student.get('/announcements')
  check(
    'SECURITY: a student outside the course sees only the platform one',
    r.status === 200 &&
      !r.data.items.some((a) => a.id === ann.id) &&
      r.data.items.some((a) => a.id === platform.id),
  )
  r = await student2.get('/notifications?category=ANNOUNCEMENT')
  check('preference respected: no announcement notification for student2', r.data.items.length === 0)
  r = await student.post('/announcements', {
    title: 'x',
    content: 'yyy',
    priority: 'NORMAL',
    sendEmail: false,
  })
  check('SECURITY: students cannot post announcements (403)', r.status === 403)
  r = await lecturer2.put(`/announcements/${ann.id}`, {
    courseId: c,
    title: 'Changed',
    content: 'Changed text',
    priority: 'NORMAL',
    sendEmail: false,
  })
  check('SECURITY: only the author can edit (404)', r.status === 404)
  r = await lecturer.del(`/announcements/${ann.id}`)
  check('author deletes the announcement', r.status === 204)

  r = await student2.get('/me/engagement')
  check(
    'XP from learning (exams, practice, plan, recommendation), level and streak',
    r.status === 200 && r.data.xp >= 50 && r.data.level >= 1 && r.data.currentStreak === 1,
    JSON.stringify(r.data),
  )
  r = await student2.get('/me/badges')
  check(
    'badges: "First Step" earned, others show progress',
    r.status === 200 &&
      r.data.length === 6 &&
      r.data.find((b) => b.code === 'FIRST_STEP').earned &&
      r.data.some((b) => !b.earned && b.progress.target > 0),
  )
  r = await student2.get('/me/points/history')
  check(
    'XP history lists each activity once',
    r.status === 200 &&
      r.data.items.length >= 4 &&
      new Set(r.data.items.map((i) => `${i.sourceType}:${i.sourceId}:${i.description}`)).size ===
        r.data.items.length,
  )
  r = await student2.get('/me/streak?days=7')
  check(
    'study heatmap: 7 days, today has activity',
    r.status === 200 && r.data.days.length === 7 && r.data.days[6].activities > 0,
  )
  r = await student2.get(`/courses/${c}/leaderboard?period=WEEK`)
  check(
    'leaderboard shows short names only ("Nimali S."), no emails or marks',
    r.status === 200 &&
      r.data.entries.some((e) => e.isMe && e.displayName === 'Nimali S.') &&
      !JSON.stringify(r.data).includes('@') &&
      !JSON.stringify(r.data).includes('percentage'),
  )
  r = await student.get(`/courses/${c}/leaderboard`)
  check('SECURITY: leaderboard of a course you are not in (404)', r.status === 404)
  r = await lecturer.get(`/lecturer/courses/${c}/engagement`)
  check('lecturer sees class engagement', r.status === 200 && r.data.activeThisWeek >= 1)
  r = await admin.get('/admin/engagement/overview')
  check('admin engagement overview', r.status === 200 && r.data.streakBuckets.length === 4)

  const month = new Date().toISOString().slice(0, 7)
  r = await lecturer.post(`/courses/${c}/pricing`, { period: month, price: 2500 })
  check("lecturer sets this month's price", r.status === 201)
  r = await lecturer.post(`/courses/${c}/pricing`, { period: month, price: 3000 })
  check('one price per month (409 duplicate)', r.status === 409)
  r = await lecturer2.post(`/courses/${c}/pricing`, { period: '2030-01', price: 1 })
  check('SECURITY: another lecturer cannot set prices (404)', r.status === 404)
  r = await anon.get(`/catalog/courses?search=PHY-${run}`)
  const item = r.data?.items?.find((x) => x.id === c)
  check(
    'public catalogue lists the course with its monthly price',
    r.status === 200 && item?.periods.some((p) => p.period === month && Number(p.price) === 2500),
    JSON.stringify(r.data).slice(0, 300),
  )
  const pricingId = item.periods.find((p) => p.period === month).pricingId
  r = await student2.post('/cart/items', { pricingId })
  check('already-enrolled student cannot buy the course again (409)', r.status === 409)
  r = await student.post('/cart/items', { pricingId })
  check(
    'student adds the course to the cart',
    r.status === 201 && r.data.items.length === 1 && Number(r.data.total) === 2500,
  )
  r = await student.post('/cart/items', { pricingId })
  check('the same item cannot be added twice (409)', r.status === 409)
  r = await student.post('/registrations/checkout')
  const pay = r.data?.payment
  check(
    'checkout: one payment with a unique reference, cart emptied',
    r.status === 201 &&
      /^REG-\d{4}-\d{5}$/.test(pay.reference) &&
      pay.status === 'AWAITING_SLIP' &&
      r.data.bank.accountNumber,
    JSON.stringify(r.data).slice(0, 300),
  )
  check(
    'registration waits for payment',
    (await student.get('/me/registrations')).data.some(
      (x) => x.courseId === c && x.status === 'PENDING_PAYMENT',
    ) && (await student.get('/cart')).data.items.length === 0,
  )
  r = await student.post('/registrations/checkout')
  check('checkout with an empty cart (409)', r.status === 409)
  r = await student2.get(`/me/payments/${pay.id}`)
  check('SECURITY: another student cannot see this payment (404)', r.status === 404)
  const slip = (amount, file = makePdf(['Bank slip', pay.reference])) => {
    const f = new FormData()
    f.set('file', file, 'slip.pdf')
    f.set('paymentDate', new Date().toISOString().slice(0, 10))
    f.set('paymentMethod', 'BANK_TRANSFER')
    f.set('amount', String(amount))
    return student.upload(`/payments/${pay.id}/slip`, f)
  }
  r = await slip(2000)
  check('slip with the wrong amount is rejected (400)', r.status === 400)
  r = await slip(2500, new Blob(['MZ fake exe'], { type: 'application/pdf' }))
  check('SECURITY: a fake PDF slip is rejected (415)', r.status === 415)
  r = await slip(2500)
  check(
    'student uploads the bank slip (PENDING)',
    r.status === 200 && r.data.status === 'PENDING' && r.data.slips.length === 1,
  )
  r = await slip(2500)
  check('a second slip while waiting is refused (409)', r.status === 409)
  r = await student.post(`/admin/payments/${pay.id}/approve`)
  check('SECURITY: a student cannot approve payments (403)', r.status === 403)
  r = await admin.get('/admin/payments?status=PENDING')
  check(
    'admin sees the pending payment with the student',
    r.status === 200 &&
      r.data.counts.pending >= 1 &&
      r.data.page.items.some((p) => p.id === pay.id && p.student.fullName === 'Kasun Perera'),
  )
  r = await admin.post(`/admin/payments/${pay.id}/reject`, { reason: 'no' })
  check('a rejection needs a real reason (400)', r.status === 400)
  r = await admin.post(`/admin/payments/${pay.id}/reject`, {
    reason: 'The slip is not readable. Please upload a clearer photo.',
  })
  check(
    'admin rejects the slip; student is told why',
    r.status === 200 &&
      r.data.status === 'REJECTED' &&
      JSON.stringify((await student.get('/notifications?category=PAYMENT')).data).includes('not readable'),
  )
  r = await slip(2500)
  check(
    'student uploads a new slip after rejection',
    r.status === 200 && r.data.status === 'PENDING' && r.data.slips.length === 2,
  )
  r = await admin.post(`/admin/payments/${pay.id}/approve`)
  check(
    'admin approves: registration ACTIVE',
    r.status === 200 &&
      r.data.status === 'APPROVED' &&
      r.data.registrations.every((x) => x.status === 'ACTIVE'),
  )
  r = await admin.post(`/admin/payments/${pay.id}/approve`)
  check('a payment cannot be approved twice (409)', r.status === 409)
  r = await student.get(`/courses/${c}`)
  check('the student can now open the course (enrolled by the payment)', r.status === 200)
  r = await admin.get(`/admin/payments/${pay.id}`)
  check(
    'payment history: created, slip, rejected, slip, approved',
    r.status === 200 &&
      r.data.history.map((h) => h.action).join(',') ===
        'CREATED,SLIP_UPLOADED,REJECTED,SLIP_UPLOADED,APPROVED',
  )
  const slipId = r.data.payment.slips[0].id
  r = await student2.get(`/payments/${pay.id}/slips/${slipId}/download`)
  check('SECURITY: another student cannot download the slip (404)', r.status === 404)
  r = await student.get(`/payments/${pay.id}/slips/${slipId}/download`)
  check('owner can download their slip', r.status === 200)
}

async function part7() {
  part('Part 7 · Real dashboards for students, lecturers and admins')
  let r = await student2.get('/dashboard/student')
  check(
    'student dashboard: XP, level, streak and week',
    r.status === 200 && r.data.level.xp > 0 && r.data.level.level >= 1 && r.data.week.length === 7,
  )
  check(
    'student dashboard: average score from released results',
    r.data.kpis.averageScore !== null && r.data.kpis.courses >= 1,
  )
  check(
    'student dashboard: 16-week heatmap and weekly goal',
    r.data.heatmap.weeks.length === 16 &&
      r.data.heatmap.weeks.every((w) => w.length === 7) &&
      r.data.weeklyGoal.lessons.target > 0,
  )
  r = await student.get('/dashboard/lecturer')
  check('SECURITY: a student cannot open the lecturer dashboard (403)', r.status === 403)
  r = await student.get('/dashboard/admin')
  check('SECURITY: a student cannot open the admin dashboard (403)', r.status === 403)
  r = await lecturer.get('/dashboard/admin')
  check('SECURITY: a lecturer cannot open the admin dashboard (403)', r.status === 403)
  r = await anon.get('/dashboard/student')
  check('SECURITY: dashboards need sign-in (401)', r.status === 401)
  r = await lecturer.get('/dashboard/lecturer')
  check(
    'lecturer dashboard: own courses, students and class average',
    r.status === 200 &&
      r.data.kpis.courses >= 1 &&
      r.data.kpis.activeStudents >= 1 &&
      r.data.kpis.classAverage !== null,
  )
  check(
    'lecturer dashboard: marking %, today list and class activity',
    typeof r.data.hero.markedPercent === 'number' &&
      Array.isArray(r.data.today) &&
      r.data.activity.weeks.length === 16,
  )
  const l2 = await lecturer2.get('/dashboard/lecturer'),
    l2Courses = await lecturer2.get('/courses/mine')
  check(
    'PRIVACY: a second lecturer only counts their own courses',
    l2.status === 200 &&
      l2.data.kpis.courses === l2Courses.data.filter((x) => x.status !== 'ARCHIVED').length &&
      l2.data.kpis.courses < r.data.kpis.courses,
  )
  r = await admin.get('/dashboard/admin')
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

const parts = { part1, part2, part3, part4, part5, part6, part7 }
const only = process.argv[2]
for (const [name, fn] of Object.entries(parts)) {
  if (only && !only.split(',').includes(name) && !ctx.ready) {
    /* run all parts in order; they depend on each other */
  }
  try {
    await fn()
  } catch (e) {
    check(`${name} crashed`, false, e.stack)
  }
}
process.exit(summary() > 0 ? 1 : 0)
