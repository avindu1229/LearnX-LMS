import { check } from '../lib/checks.mjs'
import { lecturer, student2, ctx } from '../lib/users.mjs'

/** The lecturer makes AI flashcards, checks them and shares them. */
export async function sharedFlashcards() {
  const { privateSet } = ctx

  let r = await lecturer.post('/flashcard-sets/generate', {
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
