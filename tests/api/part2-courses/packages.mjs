import { check } from '../lib/checks.mjs'
import { admin, lecturer, lecturer2, ctx } from '../lib/users.mjs'
import { assign } from './assign-lecturer.mjs'

/** The admin gives the lecturer two classes. The lecturer puts each topic into a month. */
export async function packages() {
  let r = await assign(13)
  const course = r.data.id
  r = await lecturer.get(`/courses/${course}/packages`)
  check('the course starts with its theory class', r.data?.length === 1 && r.data[0].kind === 'MAIN')
  const main = r.data[0].id

  const classes = `/courses/${course}/packages`
  const paperClass = { kind: 'PAPER', name: 'Paper class' }
  r = await lecturer.post(classes, paperClass)
  check('SECURITY: a lecturer cannot add a class (403)', r.status === 403)
  r = await lecturer.post(`/courses/${course}/class-requests`, { name: 'Paper class' })
  check('a lecturer asks for a class', r.status === 201)
  r = await lecturer2.post(`/courses/${course}/class-requests`, { name: 'Hack' })
  check('SECURITY: only for their own course (404)', r.status === 404)
  r = await admin.get('/notifications')
  check('the admin gets the request', JSON.stringify(r.data).includes('A lecturer asks for a class'))
  r = await admin.post(classes, paperClass)
  check('admin adds a paper class', r.status === 201 && r.data.name === 'Paper class')
  const paper = r.data.id
  r = await admin.post(classes, paperClass)
  check('two classes cannot have the same name (409)', r.status === 409)

  const topic = (body) => lecturer.post(`/courses/${course}/topics`, body)
  r = await topic({ name: 'Welcome' })
  const welcome = r.data.id
  r = await topic({ name: 'Atoms', packageId: main, period: '2026-05' })
  check('a topic gets a class and a month', r.status === 201 && r.data.period === '2026-05')
  const may = r.data.id
  r = await topic({ name: 'Waves', packageId: main, period: '2026-12' })
  const december = r.data.id
  r = await topic({ name: 'May paper', packageId: paper, period: '2026-05' })
  const mayPaper = r.data.id
  r = await topic({ name: 'No month', packageId: main })
  check('a class without a month is refused (400)', r.status === 400)
  r = await lecturer.post(`/courses/${ctx.courseId}/topics`, { name: 'X', packageId: main, period: '2026-05' })
  check('a class of another course is refused (400)', r.status === 400)
  r = await admin.del(`/packages/${paper}`)
  check('a class with topics cannot be deleted (409)', r.status === 409)
  ctx.months = { course, main, paper, welcome, may, december, mayPaper }
}
