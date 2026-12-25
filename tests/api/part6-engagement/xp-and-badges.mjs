import { check } from '../lib/checks.mjs'
import { admin, lecturer, student, student2, ctx } from '../lib/users.mjs'

/** XP, badges, streaks and the leaderboard. */
export async function xpAndBadges() {
  const c = ctx.courseId

  let r = await student2.get('/me/engagement')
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
}
