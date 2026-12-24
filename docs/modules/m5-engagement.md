# M5: Engagement, Notifications & Course Registration

**Code:** `backend/LearnX.Api/Modules/Engagement/` · `frontend/src/modules/engagement/` · migrations `003`, `500–599`

## Already there

- The `notifications` table, plus `INotificationService.NotifyAsync(userId, title, message, link)`. **Every module calls this, so keep its signature stable.**
- `GET /api/notifications`, `POST /api/notifications/{id}/read`, and `POST /api/notifications/read-all`.
- The `/notifications` page, the bell in the top bar, and a dashboard widget.
- `courses.price_lkr` and `enrollments.status`, which has the values `PENDING_PAYMENT`, `ACTIVE` and `CANCELLED`.
- Starter pages: `/student/register-courses`, `/lecturer/announcements` and `/admin/payments`.

## MUST

1. **Announcements:**
   - A lecturer sends one to the students of their own course.
   - The admin sends platform-wide announcements.
   - Each announcement also creates notifications.
2. **Email notifications:**
   - Send the important events by email too.
   - Use `IEmailSender`; in development the emails appear in Mailpit at http://localhost:8025.
3. **Course registration:**
   - The student browses PUBLISHED courses with prices and course periods, for example a month.
   - Add to the cart, then register.
   - The enrolment is created as `PENDING_PAYMENT`.
4. **Manual payment:**
   - Show the bank-transfer instructions.
   - The admin writes the bank account and a WhatsApp number on the payments page.
   - The student sends the slip to that WhatsApp number (LearnX opens it with a ready message), or uploads it here.
   - The student uploads a payment slip: image or PDF, type and size checked, stored outside the web root, downloadable only by the student and the admin.
5. **Verification:**
   - The admin approves or rejects a slip, with a reason.
   - Approval makes the enrolment **`ACTIVE`**, opens only the paid month, and notifies the student.
   - Rejection notifies the student too.
6. **Engagement:** XP points, badges and streaks, plus a basic leaderboard.

## Boundaries (spec section 2)

- **M3 owns marks.** M5 never calculates or changes results.
- **M4 decides weak topics.** M5 only delivers M4's message.
- **M2 owns content.** M5 only activates access through `enrollments.status`.
- There is no payment gateway: students pay outside the system and upload proof.

## Security tests

- Student A downloads student B's payment slip by changing the id; expect 403.
- A student calls the approve-payment endpoint; expect 403.
- Upload a `.html` or `.exe` file as a slip; expect it to be rejected.
- Approve the same slip twice; this must not create two enrolments or give XP twice.
- A student marks someone else's notification as read; expect 404. This is already handled.
