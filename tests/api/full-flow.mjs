// Tests the whole LearnX backend, one feature after another, with security checks.
// Start the backend with SEED_DEMO_DATA=true, then run:   node tests/api/full-flow.mjs
// Settings: API_URL (default http://localhost:5296/api), ADMIN_EMAIL, ADMIN_PASSWORD, DEMO_PASSWORD.
import { check, summary } from './lib/checks.mjs'
import { part1 } from './part1-security/index.mjs'
import { part2 } from './part2-courses/index.mjs'
import { part3 } from './part3-ai/index.mjs'
import { part4 } from './part4-exams/index.mjs'
import { part5 } from './part5-analytics/index.mjs'
import { part6 } from './part6-engagement/index.mjs'
import { part7 } from './part7-dashboards/index.mjs'

// The parts run in this order, because each part needs what the earlier parts made.
const parts = { part1, part2, part3, part4, part5, part6, part7 }

for (const [name, runPart] of Object.entries(parts)) {
  try {
    await runPart()
  } catch (e) {
    check(`${name} crashed`, false, e.stack)
  }
}
process.exit(summary() > 0 ? 1 : 0)
