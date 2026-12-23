import { check } from '../lib/checks.mjs'
import { admin, lecturer, lecturer2, student, ctx } from '../lib/users.mjs'
import { assign } from './assign-lecturer.mjs'

/** The lecturer adds months to a class. An empty month can be deleted, a used one cannot. */
export async function months() {
  const { main } = ctx.months
  const path = `/packages/${main}/months`
  let r = await lecturer.get(`/packages/${main}`)
  check('a month that a topic uses is there', r.data?.months?.some((m) => m.period === '2026-05'))
  r = await lecturer.post(path, { period: '2026-10', title: 'Light' })
  check('lecturer adds a month with a title', r.status === 201 && r.data.title === 'Light')
  const october = r.data.id
  r = await lecturer.post(path, { period: '2026-10' })
  check('the same month twice is refused (409)', r.status === 409)
  r = await lecturer.post(path, { period: '2026-13' })
  check('a wrong month is refused (400)', r.status === 400)
  r = await lecturer2.post(path, { period: '2026-11' })
  check('SECURITY: another lecturer cannot add a month (404)', r.status === 404)
  r = await admin.post(path, { period: '2026-11' })
  check('SECURITY: an admin cannot add a month (403)', r.status === 403)
  r = await lecturer.put(`/months/${october}`, { title: 'Light and mirrors' })
  check('lecturer changes the title', r.data?.title === 'Light and mirrors')
  const empty = (await lecturer.post(path, { period: '2026-09' })).data.id
  r = await lecturer2.del(`/months/${empty}`)
  check('SECURITY: another lecturer cannot delete a month (404)', r.status === 404)
  r = await lecturer.del(`/months/${empty}`)
  check('an empty month can be deleted', r.status === 204)
}

/** A tute, a paper and a recording in October, each with its own date. */
export async function lessons() {
  const { course, main } = ctx.months
  const topic = { name: 'Mirrors', packageId: main, period: '2026-10' }
  const topicId = (await lecturer.post(`/courses/${course}/topics`, topic)).data.id
  const add = async (title, lessonDate, more) => {
    const form = new FormData()
    const fields = { topicId, title, lessonDate, language: 'EN', publish: true, description: 'Secret', ...more }
    for (const [name, value] of Object.entries(fields)) form.set(name, String(value))
    return (await lecturer.upload(`/courses/${course}/materials`, form)).data
  }
  const tute = await add('Mirror tute', '2026-10-03', { text: 'A mirror reflects light.' })
  check('a tute keeps its date', tute.lessonType === 'TUTE' && tute.lessonDate === '2026-10-03')
  const paper = await add('Mirror paper', '2026-10-20', { text: 'Question 1', isPaper: true })
  check('a paper is a paper', paper.lessonType === 'PAPER')
  await add('Mirror recording', '2026-10-10', { url: 'https://example.com/m', isRecording: true })

  const change = { title: 'Mirror paper', topicId, language: 'EN', status: 'PUBLISHED' }
  let r = await lecturer.put(`/materials/${paper.id}`, change)
  check('type and date stay when they are not sent', r.data?.lessonType === 'PAPER' && r.data.lessonDate === '2026-10-20')
  r = await lecturer.put(`/materials/${paper.id}`, { ...change, lessonDate: '2026-10-22' })
  check('lecturer changes the date', r.data?.lessonDate === '2026-10-22')

  const october = `/packages/${main}/months/2026-10`
  r = await lecturer.get(october)
  const { month, lessons } = r.data
  check('the month counts its lessons', month.tutes === 1 && month.papers === 1 && month.recordings === 1)
  check('the lessons are in the order of their dates', lessons.map((l) => l.lessonType).join() === 'TUTE,RECORDING,PAPER')
  r = await lecturer.del(`/months/${month.id}`)
  check('a month with topics cannot be deleted (409)', r.status === 409)
  r = await student.get(october)
  const text = JSON.stringify(r.data?.lessons)
  check('a closed month shows titles and dates', r.data?.isOpen === false && text.includes('Mirror tute'))
  check('SECURITY: but no link and no description', !text.includes('example.com') && !text.includes('Secret'))
}

/** Students can look at every published course, to choose a class. */
export async function browseClasses() {
  const { main } = ctx.months
  let r = await student.get('/browse/classes')
  const found = r.data?.find((item) => item.class.id === main)
  check('the class list shows the class and what is inside', found?.class.papers === 1 && found.class.openMonthCount > 0)
  const draft = (await assign(12)).data.id
  const hidden = (await admin.get(`/courses/${draft}/packages`)).data[0].id
  check('a draft course is not in the list', !r.data.some((item) => item.course.id === draft))
  r = await student.get(`/packages/${hidden}`)
  check('SECURITY: a class of a draft course is closed (404)', r.status === 404)
  r = await lecturer.get('/me/classes')
  check('the lecturer sees all own classes', r.data?.some((item) => item.class.id === hidden))
  r = await lecturer2.get(`/packages/${main}`)
  check('SECURITY: another lecturer cannot open the class (404)', r.status === 404)
}
