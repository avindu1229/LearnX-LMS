import { check } from '../lib/checks.mjs'
import { lecturer, lecturer2, ctx } from '../lib/users.mjs'
import { makePdf } from '../lib/make-pdf.mjs'

/** A topic can be deleted when all its lessons are removed, also when a removed lesson had a file. */
export async function deleteTopic() {
  const { course } = ctx.months
  const topic = (await lecturer.post(`/courses/${course}/topics`, { name: 'Topic to delete' })).data
  const form = new FormData()
  form.set('topicId', String(topic.id))
  form.set('title', 'Lesson to remove')
  form.set('file', makePdf(['Only for this test']), 'lesson.pdf')
  form.set('language', 'EN')
  form.set('publish', 'true')
  const lesson = await lecturer.upload(`/courses/${course}/materials`, form)
  check('the test lesson is saved', lesson.status === 201, JSON.stringify(lesson.data))
  let r = await lecturer.del(`/topics/${topic.id}`)
  check(
    'a topic with one lesson stays (409)',
    r.status === 409 && JSON.stringify(r.data).includes('1 lesson in'),
  )
  await lecturer.del(`/materials/${lesson.data.id}`)
  r = await lecturer2.del(`/topics/${topic.id}`)
  check('SECURITY: another lecturer cannot delete the topic (404)', r.status === 404)
  r = await lecturer.del(`/topics/${topic.id}`)
  check('after its lesson is removed, the topic can be deleted', r.status === 204, JSON.stringify(r.data))
  const left = (await lecturer.get(`/courses/${course}/topics`)).data
  check(
    'the topic is gone',
    left.every((t) => t.id !== topic.id),
  )
}
