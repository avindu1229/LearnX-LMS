import { check } from '../lib/checks.mjs'
import { admin, ctx } from '../lib/users.mjs'

/** The admin changes the limits for weak and strong topics. */
export async function analyticsSettings() {

  let r = await admin.put('/admin/analytics/settings', {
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
}
