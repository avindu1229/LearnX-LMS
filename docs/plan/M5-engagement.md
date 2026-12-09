# M5: Engagement, communication & course registration

> "MOTIVATE & INFORM" — notification centre (in-app + email, categories, preferences), course announcements, XP / points history, badges, streaks, course leaderboard, course marketplace with monthly pricing, cart, checkout with a unique payment reference, bank-transfer slip upload, payment verification by admin (or the course lecturer), and enrolment activation.

**Owner:** M5 member · **Code:** `backend/LearnX.Api/Modules/Engagement/` (+ `Modules/Registration/` for cart and payments), `frontend/src/modules/engagement/` · **Migrations:** `003`, `500–599`
**Read first:** `docs/plan/README.md`, `docs/plan/API_CONTRACT.md` (sections 1–5, 10–13).

## 1. Status

Built: `notifications` table, `INotificationService.NotifyAsync(userId, title, message, link)`, `GET /api/notifications`, read / read-all endpoints, the `/notifications` page and the bell. Everything else is "Coming soon".

## 2. What M5 owns and does not own

| Owns | Does not own |
|---|---|
| Notifications, preferences, email sending rules, announcements | Deciding *what* to recommend (M4) or *when* an exam is (M3) |
| XP, point transactions, badges, streaks, learning days, leaderboard | Academic marks (M3); XP is engagement, not marks |
| Pricing, cart, registrations, payments, slips, verification | Course content and access checks (M2); M5 activates enrolment only through `IEnrollmentService` |
| `INotificationService` (full version), `IEngagementService` (real implementation), exam reminder job | Login, roles (M1) |

## 3. Tables

```sql
-- 500_notifications_v2.sql
ALTER TABLE notifications
  ADD COLUMN category varchar(20) NOT NULL DEFAULT 'SYSTEM'
    CHECK (category IN ('EXAM','RESULT','COURSE','MATERIAL','RECOMMENDATION','ACHIEVEMENT','ANNOUNCEMENT','SYSTEM','SECURITY','PAYMENT')),
  ADD COLUMN reference_type varchar(30),
  ADD COLUMN reference_id integer;
CREATE TABLE notification_preferences (user_id int REFERENCES users ON DELETE CASCADE, category varchar(20),
  in_app_enabled boolean NOT NULL DEFAULT true, email_enabled boolean NOT NULL DEFAULT false, PRIMARY KEY (user_id, category));
-- no row = defaults: in-app on; email on for EXAM, RESULT, PAYMENT, SECURITY, URGENT announcements

-- 510_announcements.sql
CREATE TABLE announcements (id int identity PK, course_id int NULL REFERENCES courses, author_id int NOT NULL REFERENCES users,
  title varchar(150) NOT NULL, content text NOT NULL, priority varchar(9) CHECK (priority IN ('NORMAL','IMPORTANT','URGENT')),
  published_at timestamptz DEFAULT now(), expires_at timestamptz, created_at, updated_at);

-- 520_engagement.sql
CREATE TABLE point_transactions (id bigint identity PK, student_id int REFERENCES users, activity varchar(25),
  source_type varchar(30), source_id int, course_id int NULL, points int NOT NULL, description varchar(150),
  created_at timestamptz DEFAULT now(), UNIQUE (student_id, activity, source_type, source_id));
CREATE TABLE learning_days (student_id int, day date, activities int DEFAULT 1, PRIMARY KEY (student_id, day));
CREATE TABLE streaks (student_id int PRIMARY KEY, current_streak int DEFAULT 0, longest_streak int DEFAULT 0, last_activity_date date);

-- 530_badges_seed.sql
CREATE TABLE badges (id int identity PK, code varchar(30) UNIQUE, name varchar(60), description varchar(200), icon varchar(30),
  criteria_type varchar(30), criteria_value int);
CREATE TABLE student_badges (student_id int, badge_id int REFERENCES badges, earned_at timestamptz DEFAULT now(), PRIMARY KEY (student_id, badge_id));
INSERT INTO badges (...) VALUES  -- FIRST_STEP, SEVEN_DAY_LEARNER, QUIZ_MASTER, COURSE_EXPLORER, IMPROVING_STUDENT, FLASHCARD_FAN (contract 10.4)

-- 540_pricing_cart.sql
CREATE TABLE course_pricing (id int identity PK, course_id int REFERENCES courses, period char(7) NOT NULL,  -- 'YYYY-MM'
  price numeric(10,2) NOT NULL CHECK (price >= 0), currency char(3) NOT NULL DEFAULT 'LKR', is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(), UNIQUE (course_id, period));
CREATE TABLE carts (id int identity PK, student_id int UNIQUE REFERENCES users, created_at, updated_at);
CREATE TABLE cart_items (id int identity PK, cart_id int REFERENCES carts ON DELETE CASCADE, course_pricing_id int REFERENCES course_pricing,
  price_snapshot numeric(10,2) NOT NULL, added_at timestamptz DEFAULT now(), UNIQUE (cart_id, course_pricing_id));

-- 550_registrations_payments.sql
CREATE SEQUENCE payment_reference_seq;
CREATE TABLE payments (id int identity PK, student_id int REFERENCES users, reference varchar(20) UNIQUE NOT NULL, -- REG-2026-00125
  amount numeric(10,2), currency char(3) DEFAULT 'LKR',
  status varchar(13) CHECK (status IN ('AWAITING_SLIP','PENDING','APPROVED','REJECTED')),
  payment_method varchar(15), payment_date date, note varchar(300), submitted_at timestamptz,
  verified_at timestamptz, verified_by int REFERENCES users, rejection_reason varchar(500), created_at timestamptz DEFAULT now());
CREATE TABLE course_registrations (id int identity PK, student_id int REFERENCES users, course_id int REFERENCES courses,
  course_pricing_id int REFERENCES course_pricing, period char(7), price numeric(10,2), payment_id int REFERENCES payments,
  status varchar(17) CHECK (status IN ('PENDING_PAYMENT','PAYMENT_SUBMITTED','ACTIVE','REJECTED','CANCELLED')),
  created_at timestamptz DEFAULT now(), updated_at timestamptz);
CREATE UNIQUE INDEX one_live_registration ON course_registrations (student_id, course_id, period) WHERE status <> 'CANCELLED';
CREATE TABLE payment_slips (id int identity PK, payment_id int REFERENCES payments, file_id int REFERENCES stored_files, uploaded_at timestamptz DEFAULT now());
CREATE TABLE payment_history (id int identity PK, payment_id int REFERENCES payments, action varchar(15), by_user int, reason varchar(500), at timestamptz DEFAULT now());
```
(Write `int identity PK` out as `integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY`, add `NOT NULL` where a value is always needed.)

Reference format: `'REG-' || extract(year from now()) || '-' || lpad(nextval('payment_reference_seq')::text, 5, '0')`.

## 4. Build steps (guide section 26 order)

### Step 1: Notification service v2 (Phase 2, early — everyone uses it)
- [ ] Migration 500. Implement `NotifyAsync(userId, NotificationRequest)`, `NotifyManyAsync`, `NotifyCourseStudentsAsync` (one `INSERT … SELECT` for all ACTIVE students); keep the old signature working (category `SYSTEM`).
- [ ] Respect preferences: skip in-app if disabled (except SECURITY); email if `request.Email` and preference allows (defaults in section 3). Email through `IEmailSender` with a simple HTML template (LearnX logo text, title, message, button to the link). Never put marks or personal data beyond the user's own in emails.
- [ ] Emails are sent from a background queue so a slow mail server does not slow the request.

### Step 2: Notification centre UI and preferences
- [ ] Extend `GET /notifications` (category, unreadOnly, paging), `unread-count`, `DELETE`, preferences GET/PUT.
- [ ] Frontend `/notifications`: tabs All / Unread, category chips with icons, grouped by day ("Today", "Yesterday"), click → mark read + go to link, "Mark all read". Settings panel: table category × (In-app, Email) toggles; SECURITY email locked with a lock icon.
- [ ] Bell: poll `unread-count` every 60 s (pause when the tab is hidden), dropdown with the latest 5.

### Step 3: Announcements
- [ ] Migration 510 + endpoints (contract 10.3). Lecturer can post only to own courses (`IsCourseLecturerAsync`); `courseId = null` only for admin. Notify enrolled students (`ANNOUNCEMENT`); URGENT/IMPORTANT + `sendEmail` → email.
- [ ] Frontend `/announcements`: list with priority badges (URGENT red with icon + text), course filter; lecturer/admin "New announcement" form (course select limited to own courses, priority, expiry, email toggle) and edit/delete. Dashboard widget shows the latest 3.

### Step 4: Course pricing and marketplace
- [ ] Migration 540. Pricing endpoints (owner lecturer, admin). Seed (dev) pricing for SCI-101 and MAT-101 for the current and next month using `courses.price_lkr`.
- [ ] Catalogue endpoints `GET /catalog/courses`, `GET /catalog/courses/{id}` (PUBLISHED + active pricing; `myStatus` when signed in).
- [ ] Frontend `/student/register-courses`: search + subject filter, course cards (code, title, lecturer, topic count, period select, price, "Add to cart" / "In cart" / "Active"); `/student/register-courses/:courseId`: details + topic preview. Lecturer pricing form inside the course page (M2 tab links to your component — agree with the lead).

### Step 5: Cart and checkout
- [ ] Cart endpoints; `price_snapshot` saved when added; `priceChanged` when the current price differs.
- [ ] `POST /registrations/checkout` in one transaction: lock cart → create payment (`AWAITING_SLIP`, reference) → registrations (`PENDING_PAYMENT`) → clear cart. Bank details from `.env` (`PAYMENT_BANK_NAME`, `PAYMENT_ACCOUNT_NAME`, `PAYMENT_ACCOUNT_NUMBER`, `PAYMENT_BRANCH`; add to `.env.example` with fake values).
- [ ] Frontend `/student/cart`: items, remove, total, "Proceed to registration" → summary → bank-transfer instructions page (amount, **reference in large text with a copy button**, "Upload slip now" button). `GET /me/registrations` list ("My registrations").

### Step 6: Payment slip upload
- [ ] Migration 550. `POST /payments/{id}/slip` (multipart, `IFileStorage` category `PAYMENT_SLIP`, amount must equal, date not in the future), allowed when `AWAITING_SLIP` or `REJECTED`; status → `PENDING`, registrations → `PAYMENT_SUBMITTED`; history row; notify verifiers (admins + lecturers if enabled).
- [ ] `GET /me/payments`, `GET /me/payments/{id}`, slip download.
- [ ] Frontend `/student/payments`: list with status chips (Awaiting slip / Pending review / Approved / Rejected + reason), detail page `/student/payments/:paymentId` with status timeline, slip preview, re-submit form when rejected.

### Step 7: Payment verification and enrolment activation
- [ ] Admin endpoints (`/admin/payments…`) and lecturer endpoints (`/lecturer/payments…`, only with `PAYMENT_LECTURER_VERIFY=true` and every registration in own courses).
- [ ] Approve in **one transaction**: check status `PENDING` (`SELECT … FOR UPDATE`) → payment APPROVED + verifier → registrations ACTIVE → `IEnrollmentService.ActivateAsync(studentId, courseId, "PAYMENT")` per course → history → commit → notify student (`PAYMENT`, email) → activity log. Reject: reason required, registrations REJECTED, notify.
- [ ] Frontend `/admin/payments`: counters (Pending, Approved today, Rejected, Awaiting slip), table (reference, student, courses, amount, submitted), `/admin/payments/:paymentId`: slip viewer (PDF/image inline), details, Approve / Reject (reason dialog). Admin dashboard "Needs attention" shows pending payments.

### Step 8: Engagement engine (XP, streaks, badges)
- [ ] Migrations 520, 530. Real `EngagementService.RecordActivityAsync`: insert point transaction (unique key makes it idempotent; XP table in contract 5.4), upsert `learning_days`, update streak (yesterday → +1, today → same, older → 1; longest), 7-day streak → +30 XP once per streak, check badges, notify `ACHIEVEMENT` for each new badge.
- [ ] `EngagementResultsHandler : IResultsReleasedHandler` → QUIZ_MASTER / IMPROVING_STUDENT checks.
- [ ] Endpoints `/me/engagement`, `/me/points/history`, `/me/streak`, `/me/badges`.
- [ ] Frontend `/student/achievements`: XP total + level progress bar, streak flame (current / longest), 12-week activity heatmap, badge grid (earned in colour with date, locked greyed with progress "2/3"), points history list. Make the dashboard hero ring, KPI streak and study heatmap real.

### Step 9: Leaderboard and engagement overview
- [ ] `GET /courses/{id}/leaderboard` (week/month/all; course-scoped XP only; display name "First L."; no marks, emails or numbers).
- [ ] Frontend `/student/leaderboard`: course select, period tabs, top 3 podium, list, "You" row highlighted.
- [ ] `/lecturer/courses/{id}/engagement`, `/admin/engagement/overview` + frontend `/admin/engagement` (KPIs and simple charts).

### Step 10: Exam reminders
- [ ] `ExamReminderService` (`BackgroundService`, every 15 min): exams in `v_upcoming_exams` starting in 23–25 h with no reminder yet → `NotifyCourseStudentsAsync(EXAM, email)`; record so it is sent once (table `exam_reminders(exam_id PK, sent_at)` in your range — do not write M3's tables).

### Step 11: Security and testing (record in `docs/testing/m5-results.md`)
- [ ] Student cannot call approve/reject (`403`); lecturer cannot approve a payment for another lecturer's course (`403`) or when the feature is off.
- [ ] Student B cannot see or download student A's payment or slip (`404`).
- [ ] Approve twice / approve a REJECTED payment → `409`. Send `status: "ACTIVE"` in any student request → ignored.
- [ ] Wrong amount, future date, `.exe` slip, 8 MB slip → `400` / `415` / `413`.
- [ ] Lecturer posts an announcement to another lecturer's course → `403`.
- [ ] Same activity recorded twice → XP once. Logging in alone → no streak.
- [ ] Leaderboard shows no marks, emails or student numbers.
- [ ] Full flow: cart → checkout → slip → approve → course appears in `/courses` → notification + email in Mailpit (http://localhost:8025).

### Step 12: UML + Figma
- [ ] Use case; class diagram; sequences: Payment, Result notification; activity: Payment; component view; registration & payment state machine. Save in `docs/uml/m5/`.

## 5. Pages

| Route | Role |
|---|---|
| `/notifications` ✅ (extend) | all |
| `/announcements` | all |
| `/student/register-courses`, `/student/register-courses/:courseId` (new) | student |
| `/student/cart`, `/student/payments`, `/student/payments/:paymentId` (new) | student |
| `/student/achievements`, `/student/leaderboard` | student |
| `/lecturer/payments` (only if enabled) | lecturer |
| `/admin/payments`, `/admin/payments/:paymentId` (new), `/admin/engagement` | admin |

## 6. Demo script

Student browses the marketplace → adds Physics Dec 2026 + Maths Dec 2026 → checkout shows Rs. 4,500 and `REG-2026-00001` → uploads the slip → admin sees it in "Needs attention", opens the slip, approves → student gets a notification + email, the courses appear in "My courses" → student completes a lesson and a quiz → XP and streak go up, "First Step" badge pops → lecturer posts an URGENT announcement → leaderboard for the course.

## 7. Instructions for your AI agent

> Module: M5 Engagement, communication & course registration. Read `docs/plan/README.md`, `docs/plan/API_CONTRACT.md` (sections 1–5, 10–13) and this file.
> Work through the build steps in order, one step per PR; step 1 first because every module uses notifications. Keep the existing notification endpoints and the old `NotifyAsync` signature working. Use the exact routes, types and status values from the contract. The browser can never set a payment, registration or enrolment status; approval is one transaction and activates enrolment only through `IEnrollmentService`. Verifiers are checked by role **and** course ownership. Slips only through `IFileStorage`. XP is idempotent and never mixed with marks. New SQL only in `Sql/5xx_*.sql`. Run `dotnet build -warnaserror`, `npm run lint`, `npm run build` after each step and stop.
