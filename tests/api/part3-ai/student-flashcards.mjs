import { check } from '../lib/checks.mjs'
import { lecturer, student2, ctx } from '../lib/users.mjs'

/** The student makes private AI flashcards. */
export async function studentFlashcards() {
  let r = await student2.post('/flashcard-sets/generate', {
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
  ctx.privateSet = privateSet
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
}
