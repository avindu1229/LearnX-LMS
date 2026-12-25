import { check } from '../lib/checks.mjs'
import { admin, lecturer, lecturer2, student, student2, ctx } from '../lib/users.mjs'

/** The 15th of next month at 18:00 in Sri Lanka, and the name of that month ("2027-01"). */
function nextMonth() {
  const now = new Date()
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 15, 12, 30))
  return { startsAt: date.toISOString(), period: date.toISOString().slice(0, 7) }
}

/** A recording is a link that opens only with its month. */
export async function recordings() {
  const { course, december } = ctx.months
  const form = new FormData()
  form.set('topicId', String(december))
  form.set('title', 'Waves recording')
  form.set('url', 'https://example.com/waves')
  form.set('isRecording', 'true')
  form.set('language', 'EN')
  form.set('publish', 'true')
  let r = await lecturer.upload(`/courses/${course}/materials`, form)
  check('lecturer adds a recording', r.status === 201 && r.data.kind === 'VIDEO')
  const id = r.data.id
  r = await student.get(`/materials/${id}`)
  check('SECURITY: the recording of a closed month is closed (404)', r.status === 404)
  r = await student2.get(`/materials/${id}`)
  check('a student with the month gets the recording', r.data?.url === 'https://example.com/waves')
  r = await student.get('/notifications')
  check('no message about a closed month', !JSON.stringify(r.data).includes('Waves recording'))
}

/** Live classes: the link is only for students who have the month of the class. */
export async function liveClasses() {
  const { course, main } = ctx.months
  const { startsAt, period } = nextMonth()
  const live = { title: 'Light live', startsAt, minutes: 90, joinLink: 'https://zoom.us/j/1', packageId: main }
  const add = (body, who = lecturer) => who.post(`/courses/${course}/live-classes`, body)

  let r = await add(live)
  check('lecturer adds a live class, with the month of its date', r.status === 201 && r.data.period === period)
  const id = r.data.id
  r = await add({ ...live, startsAt: '2020-01-01T10:00:00Z' })
  check('a live class in the past is refused (400)', r.status === 400)
  r = await add({ ...live, joinLink: 'javascript:alert(1)' })
  check('SECURITY: only https links (400)', r.status === 400)
  r = await add(live, lecturer2)
  check('SECURITY: another lecturer cannot add a live class (404)', r.status === 404)
  r = await add(live, student)
  check('SECURITY: a student cannot add a live class (403)', r.status === 403)

  r = await student.get(`/courses/${course}/live-classes`)
  check('SECURITY: no link without the month', r.data?.[0]?.isOpen === false && !r.data[0].joinLink)
  r = await student.get('/me/live-classes')
  check('my live classes shows only classes I can join', !r.data?.some((l) => l.id === id))
  await admin.post('/admin/month-access', { studentId: student.user.id, packageId: main, period })
  r = await student.get('/me/live-classes')
  check('with the month, the student gets the link', r.data?.find((l) => l.id === id)?.joinLink === live.joinLink)

  r = await lecturer.put(`/live-classes/${id}`, { ...live, title: 'Light, part 2', packageId: null })
  check('lecturer opens the class to every student', r.data?.title === 'Light, part 2' && !r.data.period)
  r = await lecturer2.del(`/live-classes/${id}`)
  check('SECURITY: another lecturer cannot delete it (404)', r.status === 404)
  r = await lecturer.del(`/live-classes/${id}`)
  check('lecturer deletes the live class', r.status === 204)
}
