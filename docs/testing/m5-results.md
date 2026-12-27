# M5 test results

Date: 27 December 2026. Run on Windows 11 with .NET 10 and PostgreSQL 16, on new empty databases with demo data and the mock AI.

| Check | Result |
|---|---|
| Unit tests (`dotnet test backend/LearnX.Tests`) | 127 passed, 0 failed |
| API flow with `PAYMENT_LECTURER_VERIFY=true` | 422 passed, 0 failed (without the email checks) |
| API flow with `PAYMENT_LECTURER_VERIFY=false` | 419 passed, 0 failed (without the email checks) |
| Frontend lint and build | no errors |

The last API runs had no mail server, so `full-flow.mjs` skipped the email checks. They passed in an earlier run on the same day, with a small test mail server in place of Mailpit.

## Security checklist

| # | Test | Result | Checked by |
|---|---|---|---|
| 1 | Student calls approve | 403 | `upload-slip.mjs`, `lecturer-review.mjs` |
| 2 | Lecturer approves for another lecturer's course, or it is switched off | 403 | `lecturer-review.mjs` |
| 3 | Student B opens the payment or slip of student A | 404 | `price-and-cart.mjs`, `payment-history.mjs` |
| 4 | Approve twice | 409 | `review-payment.mjs` |
| 5 | Student sends `status: "ACTIVE"`, or `APPROVED` with a slip | ignored | `checkout-security.mjs`, `slip-security.mjs` |
| 6 | Wrong amount | 400 | `upload-slip.mjs` |
| 6 | Date in the future | 400 | `slip-security.mjs` |
| 7 | Fake file type | 415 | `upload-slip.mjs` |
| 7 | Slip over 5 MB (exactly 5 MB is fine) | 413 | `slip-security.mjs` |
| 8 | Lecturer posts to another lecturer's course | 404 (the project hides courses of others) | `post-announcements.mjs` |
| 9 | Same activity twice | XP once | by hand: one lesson completed twice |
| 10 | Logging in alone | no XP, no streak | `sign-in-streak.mjs` |
| 11 | Leaderboard | no marks or emails | `xp-and-badges.mjs` |
| 12 | Five checkouts at the same time | one payment, the others 409 | `checkout-security.mjs` |

The new tests were also run against copies of the backend with a mistake added on purpose (no cart lock, no date check,
a bigger size limit, a sign-in that counts as learning). Each mistake made the right test fail.

## Checked by hand

- Day 7 of a streak: +30 XP, once.
- An exam in 10 hours: one notification and one email for each of the 6 students. Nothing again after a restart.
- Pages in Chrome: bell menu, notifications, announcements, course details, payment page, lecturer payments, admin review. No JavaScript errors.
