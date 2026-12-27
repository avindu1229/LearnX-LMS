import { check } from '../lib/checks.mjs'
import { lecturer, student2, ctx, run } from '../lib/users.mjs'

const MAILPIT = process.env.MAILPIT_URL ?? 'http://localhost:8025'

/** The subjects of the emails to one address, or null when Mailpit does not run. */
async function mailsTo(address) {
  try {
    const { messages } = await (await fetch(`${MAILPIT}/api/v1/messages?limit=200`)).json()
    return messages.filter((m) => m.To.some((t) => t.Address === address)).map((m) => m.Subject)
  } catch {
    return null
  }
}

/** Emails go out in the background, so wait a little for the right number. */
async function countMails(address, subject, expected) {
  let count = 0
  for (let i = 0; i < 20; i++) {
    count = (await mailsTo(address)).filter((s) => s === subject).length
    if (count >= expected) break
    await new Promise((done) => setTimeout(done, 250))
  }
  return count
}

/** Important notifications also come by email, but only when the user wants that. */
export async function notificationEmails() {
  const { email } = student2.user
  if ((await mailsTo(email)) === null) return console.log('  SKIP  emails: Mailpit is not running')
  const subject = 'LearnX: Urgent announcement'
  const post = (sendEmail) =>
    lecturer.post('/announcements', {
      courseId: ctx.courseId,
      title: `Email test ${run}`,
      content: 'Please read this.',
      priority: 'URGENT',
      sendEmail,
    })
  const wantEmail = (emailEnabled) =>
    student2.put('/notifications/preferences', {
      preferences: [{ category: 'ANNOUNCEMENT', inAppEnabled: true, emailEnabled }],
    })

  await wantEmail(true) // an earlier step switched them off
  const before = await countMails(email, subject, 0)
  await post(true)
  check('an urgent announcement comes by email', (await countMails(email, subject, before + 1)) === before + 1)

  await post(false) // without "send email"
  await wantEmail(false)
  await post(true) // the student switched these emails off
  await wantEmail(true)
  await post(true)
  await countMails(email, subject, before + 2)
  await new Promise((done) => setTimeout(done, 500))
  const after = await countMails(email, subject, 0)
  check('no email when it is switched off', after === before + 2, `${after - before} emails`)
}
