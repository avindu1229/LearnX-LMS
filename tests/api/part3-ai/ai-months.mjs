import { check } from '../lib/checks.mjs'
import { lecturer, student, ctx } from '../lib/users.mjs'

/** The AI features use only the months that are open for the student. */
export async function aiMonths() {
  const { course, may, december } = ctx.months
  const ask = async (who, body) => {
    const chat = await who.post('/ai/conversations', { mode: 'COURSE', courseId: course, language: 'EN' })
    return who.post(`/ai/conversations/${chat.data.id}/messages`, body)
  }
  let r = await ask(lecturer, { content: 'What is zebrawave?' })
  check('the lecturer gets an answer from the December note', r.data?.assistantMessage?.sources.length > 0)
  r = await ask(student, { content: 'What is zebrawave?' })
  check(
    'SECURITY: the AI does not read a closed month',
    r.status === 200 && r.data.assistantMessage.sources.length === 0,
  )
  r = await ask(student, { content: 'What does an atom have?' })
  check('the AI answers from the open month', r.data?.assistantMessage?.sources.length > 0)
  r = await ask(student, { content: 'Explain it', topicId: december })
  check('SECURITY: a question about a closed topic is refused (403)', r.status === 403)

  // The AI tutor, without a course: it knows the open lessons of all courses.
  const tutor = async (who, content) => {
    const chat = await who.post('/ai/conversations', { mode: 'TUTOR', language: 'SI' })
    return (await who.post(`/ai/conversations/${chat.data.id}/messages`, { content })).data?.assistantMessage
  }
  let answer = await tutor(student, 'What does a proton do in an atom?')
  check('the AI tutor uses the notes of an open month', answer?.sources[0]?.courseId === course)
  answer = await tutor(student, 'zebrawave')
  check('SECURITY: the AI tutor does not read a closed month', answer?.sources.length === 0)
  answer = await tutor(lecturer, 'zebrawave')
  check('without a course, the AI tutor reads no notes for a lecturer', answer?.sources.length === 0)

  const practice = { courseId: course, count: 3, difficulty: 'EASY', questionType: 'MCQ', language: 'EN' }
  r = await student.post('/ai/practice', { ...practice, topicId: december })
  check('SECURITY: no practice for a closed month (404)', r.status === 404)
  r = await student.post('/ai/practice', { ...practice, topicId: may })
  check('practice for the open month works', r.status === 201)
}
