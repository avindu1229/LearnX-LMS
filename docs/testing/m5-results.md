# M5 test results

Date: 27 December 2026. Run on Windows 11 with .NET 10 and PostgreSQL 16, on new empty databases with demo data and the mock AI.

| Check | Result |
|---|---|
| Unit tests (`dotnet test backend/LearnX.Tests`) | 124 passed, 0 failed |
| API flow with `PAYMENT_LECTURER_VERIFY=true` | 405 passed, 0 failed |
| API flow with `PAYMENT_LECTURER_VERIFY=false` | 402 passed, 0 failed |
| Frontend lint and build | no errors |

The email checks used a small test mail server in place of Mailpit. Without Mailpit, `full-flow.mjs` skips them.

## Security checklist

| # | Test | Result | Checked by |
|---|---|---|---|
| 1 | Student calls approve | 403 | `upload-slip.mjs`, `lecturer-review.mjs` |
| 2 | Lecturer approves for another lecturer's course, or it is switched off | 403 | `lecturer-review.mjs` |
| 3 | Student B opens the payment or slip of student A | 404 | `price-and-cart.mjs`, `payment-history.mjs` |
| 4 | Approve twice | 409 | `review-payment.mjs` |
| 5 | Student sends `status: "ACTIVE"` | not tested; no request has such a field | read the code |
| 6 | Wrong amount | 400 | `upload-slip.mjs` |
| 6 | Date in the future | not tested; checked in `UploadSlipController.cs` | read the code |
| 7 | Fake file type | 415 | `upload-slip.mjs` |
| 7 | Slip that is too big | not tested for slips; the limit is in `FileRules.cs` | read the code |
| 8 | Lecturer posts to another lecturer's course | 404 (the project hides courses of others) | `post-announcements.mjs` |
| 9 | Same activity twice | XP once | by hand: one lesson completed twice |
| 10 | Logging in alone | not tested; only `RecordActivityAsync` changes the streak | read the code |
| 11 | Leaderboard | no marks or emails | `xp-and-badges.mjs` |
| 12 | Two checkouts at the same time | not tested; the cart rows are locked | read the code |

## Checked by hand

- Day 7 of a streak: +30 XP, once.
- An exam in 10 hours: one notification and one email for each of the 6 students. Nothing again after a restart.
- Pages in Chrome: bell menu, notifications, announcements, course details, payment page, lecturer payments, admin review. No JavaScript errors.
