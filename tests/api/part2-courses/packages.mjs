import { check } from '../lib/checks.mjs'
import { lecturer, lecturer2, ctx, run } from '../lib/users.mjs'

/** The lecturer makes a course with two packages, and puts each topic into a month. */
export async function packages() {
  let r = await lecturer.post('/courses', {
    subjectId: ctx.subjectId,
    courseCode: `MON-${run}`,
    title: 'Physics by month',
    priceLkr: 1000,
  })
  const course = r.data.id
  r = await lecturer.get(`/courses/${course}/packages`)
  check('a new course starts with a main class', r.data?.length === 1 && r.data[0].kind === 'MAIN')
  const main = r.data[0].id

  r = await lecturer.post(`/courses/${course}/packages`, { kind: 'PAPER', name: 'Paper class' })
  check('lecturer adds a paper class', r.status === 201 && r.data.name === 'Paper class')
  const paper = r.data.id
  r = await lecturer.post(`/courses/${course}/packages`, { kind: 'PAPER', name: 'Paper class' })
  check('two packages cannot have the same name (409)', r.status === 409)
  r = await lecturer2.post(`/courses/${course}/packages`, { kind: 'OTHER', name: 'Hack' })
  check('SECURITY: another lecturer cannot add a package (404)', r.status === 404)

  const topic = (body) => lecturer.post(`/courses/${course}/topics`, body)
  r = await topic({ name: 'Welcome' })
  const welcome = r.data.id
  r = await topic({ name: 'Atoms', packageId: main, period: '2026-05' })
  check('a topic gets a package and a month', r.status === 201 && r.data.period === '2026-05')
  const may = r.data.id
  r = await topic({ name: 'Waves', packageId: main, period: '2026-12' })
  const december = r.data.id
  r = await topic({ name: 'May paper', packageId: paper, period: '2026-05' })
  const mayPaper = r.data.id
  r = await topic({ name: 'No month', packageId: main })
  check('a package without a month is refused (400)', r.status === 400)
  r = await lecturer.post(`/courses/${ctx.courseId}/topics`, { name: 'X', packageId: main, period: '2026-05' })
  check('a package of another course is refused (400)', r.status === 400)
  r = await lecturer.del(`/packages/${paper}`)
  check('a package with topics cannot be deleted (409)', r.status === 409)
  ctx.months = { course, main, paper, welcome, may, december, mayPaper }
}
