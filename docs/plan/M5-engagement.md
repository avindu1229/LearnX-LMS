# M5: Engagement, communication & course registration

> **Note:** this is the plan from before the code was written, so some file names here are different now. For today's files, see [CODE_MAP.md](../CODE_MAP.md).

> **"MOTIVATE & INFORM."** Notification centre (in-app + email, categories, preferences), course and platform announcements, XP and points history, badges, streaks, course leaderboard, course marketplace with monthly pricing, cart, checkout with a unique payment reference, bank-transfer slip upload, payment verification by admin (or the course lecturer, if enabled), enrolment activation, exam reminders.

**Owner:** M5 member · **Backend:** `backend/LearnX.Api/Modules/Engagement/` (notifications, announcements, XP) and `backend/LearnX.Api/Modules/Registration/` (pricing, cart, payments) · **Frontend:** `frontend/src/modules/engagement/` · **Migrations:** `003`, `500–599`
**Read first:** [`README.md`](README.md), [`ARCHITECTURE.md`](ARCHITECTURE.md), [`API_CONTRACT.md`](API_CONTRACT.md) §1–5, §10–13, and the M5 guide PDF.

---

## 1. Main responsibilities

| Area | M5 is responsible for |
|---|---|
| Notifications | `INotificationService` (full version used by every module), categories, preferences, email sending rules, the bell and `/notifications` page |
| Announcements | Course announcements (lecturer, own courses) and platform announcements (admin), priorities, expiry, optional email |
| Engagement | XP (point transactions), levels, learning days, streaks, badges, course leaderboard; `IEngagementService` (real implementation) |
| Registration | Monthly course pricing, public catalogue (`/api/catalog`), cart, checkout with one `REG-YYYY-NNNNN` reference per checkout |
| Payments | Slip upload, verification (admin; lecturer if `PAYMENT_LECTURER_VERIFY=true`), approve/reject in one transaction, enrolment activation through `IEnrollmentService` |
| Reminders | Exam reminder 24 h before (reads `v_upcoming_exams`) |

**M5 does not own:** deciding *what* to recommend (M4) or *when* an exam is (M3), academic marks (M3; XP is engagement, not marks), course content and access checks (M2; M5 activates enrolment only through `IEnrollmentService`), login and roles (M1), file storage (lead; call `IFileStorage`).

## 2. How M5 fits with the other modules

| Direction | What |
|---|---|
| All → M5 | `INotificationService.NotifyAsync / NotifyManyAsync / NotifyCourseStudentsAsync` (contract §5.3); `IEngagementService.RecordActivityAsync` (contract §5.4) |
| M3 → M5 | `IResultsReleasedHandler` call after release (M5 checks QUIZ_MASTER and IMPROVING_STUDENT using view `v_exam_results`); view `v_upcoming_exams` for reminders |
| M4 → M5 | M4 calls notifications (`RECOMMENDATION`) and engagement (`STUDY_PLAN_ITEM_DONE`, `RECOMMENDATION_DONE`) |
| M5 → M2 | `IEnrollmentService.ActivateAsync(studentId, courseId, "PAYMENT")` inside the approve transaction; reads `courses`, `subjects`, `course_topics`, `enrollments` |
| M5 → M1 | `IEmailSender`, `IActivityLogger`; reads `users.full_name`, `student_profiles.student_number` for verifier views |
| Lead → M5 | `IFileStorage` (`PAYMENT_SLIP`), `Common/Events` |

## 3. Current status (checked on `dev`)

Built: `notifications` table (`003_notifications.sql`: id, user_id, title, message, link, is_read, created_at), `Common/Notifications/NotificationService.cs` with `NotifyAsync(userId, title, message, link)`, `Modules/Engagement/NotificationsController.cs` (`GET /api/notifications` → `{ items, unread }` latest 50, `POST /{id}/read`, `POST /read-all`), the `/notifications` page and the bell. Everything else is "Coming soon". `courses.price_lkr` exists (M2) and is used as the default price.

## 4. Architecture

### Backend
| File | Responsibility |
|---|---|
| `Common/Notifications/NotificationService.cs` (move/extend) | `INotificationService` full version: preferences, categories, email through the queue |
| `Modules/Engagement/NotificationsController.cs` (extend) | `/api/notifications…` incl. unread-count, delete, preferences |
| `Modules/Engagement/EmailQueue.cs`, `EmailQueueService.cs` | `Channel<EmailMessage>` + `BackgroundService` that sends with `IEmailSender` (a slow mail server never slows a request) |
| `Modules/Engagement/EmailTemplates.cs` | one simple HTML template (LearnX text logo, title, message, button) |
| `Modules/Engagement/AnnouncementsController.cs`, `AnnouncementStore.cs` | `/api/announcements…` |
| `Modules/Engagement/EngagementService.cs` | `IEngagementService`: XP, learning days, streaks, badges |
| `Modules/Engagement/Rules/StreakRules.cs`, `LevelRules.cs`, `BadgeRules.cs` | pure rules, unit-tested |
| `Modules/Engagement/EngagementController.cs` | `/api/me/engagement`, `/me/points/history`, `/me/streak`, `/me/badges`, leaderboard, lecturer and admin overview |
| `Modules/Engagement/EngagementResultsHandler.cs` | `IResultsReleasedHandler` → badge checks; catches its own errors |
| `Modules/Engagement/ExamReminderService.cs` | `BackgroundService`, every 15 min |
| `Modules/Registration/CatalogController.cs` | `/api/catalog/courses…` |
| `Modules/Registration/PricingController.cs` | `/api/courses/{courseId}/pricing`, `/api/pricing/{id}` |
| `Modules/Registration/CartController.cs` | `/api/cart…` |
| `Modules/Registration/RegistrationsController.cs` | checkout, `/api/me/registrations`, cancel, bank details |
| `Modules/Registration/PaymentsController.cs` | slip upload, `/api/me/payments…`, slip download |
| `Modules/Registration/PaymentVerificationController.cs` | `/api/admin/payments…`, `/api/lecturer/payments…` |
| `Modules/Registration/RegistrationStore.cs`, `PaymentStore.cs` | Dapper SQL, transactions |
| `Modules/Registration/PaymentOptions.cs` | bank details and `PAYMENT_LECTURER_VERIFY` from `.env` |

### Frontend (`modules/engagement/`)
| File | Responsibility |
|---|---|
| `index.tsx` | routes, sidebar ("Motivate" / "Inform" / "Payments"), widgets |
| `api.ts`, `types.ts` | calls and types exactly as contract §10 |
| `NotificationsPage.tsx` (extend), `NotificationBell.tsx` (extend), `pages/NotificationSettings.tsx` | notifications |
| `pages/AnnouncementsPage.tsx`, `AnnouncementForm.tsx` | `/announcements` |
| `pages/AchievementsPage.tsx`, `LeaderboardPage.tsx`, `AdminEngagementPage.tsx` | engagement |
| `pages/CatalogPage.tsx`, `CatalogCoursePage.tsx`, `CartPage.tsx`, `CheckoutDonePage.tsx` | marketplace |
| `pages/PaymentsPage.tsx`, `PaymentDetailPage.tsx`, `AdminPaymentsPage.tsx`, `AdminPaymentDetailPage.tsx`, `LecturerPaymentsPage.tsx` | payments |
| `components/PricingEditor.tsx` | used inside M2's course page (Pricing tab) — export it, M2 imports it |
| `widgets.tsx` | hero ring (XP, level, streak), KPI streak, study heatmap, notifications/announcements cards, "Needs attention" pending payments |

## 5. Database

Write these files exactly like this:

```sql
-- 500_notifications_v2.sql
ALTER TABLE notifications
    ADD COLUMN category varchar(20) NOT NULL DEFAULT 'SYSTEM'
        CHECK (category IN ('EXAM', 'RESULT', 'COURSE', 'MATERIAL', 'RECOMMENDATION', 'ACHIEVEMENT', 'ANNOUNCEMENT', 'SYSTEM', 'SECURITY', 'PAYMENT')),
    ADD COLUMN reference_type varchar(30),
    ADD COLUMN reference_id integer;
CREATE INDEX notifications_user_category_idx ON notifications (user_id, category, created_at DESC);

CREATE TABLE notification_preferences (
    user_id         integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    category        varchar(20) NOT NULL CHECK (category IN ('EXAM', 'RESULT', 'COURSE', 'MATERIAL', 'RECOMMENDATION', 'ACHIEVEMENT', 'ANNOUNCEMENT', 'SYSTEM', 'SECURITY', 'PAYMENT')),
    in_app_enabled  boolean     NOT NULL DEFAULT true,
    email_enabled   boolean     NOT NULL DEFAULT false,
    PRIMARY KEY (user_id, category)
);
-- No row = defaults: in-app on for all; email on for EXAM, RESULT, PAYMENT, SECURITY, ANNOUNCEMENT.
-- SECURITY in-app and email are always on (locked).

-- 510_announcements.sql
CREATE TABLE announcements (
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id     integer      REFERENCES courses (id),          -- NULL = platform-wide (admin only)
    author_id     integer      NOT NULL REFERENCES users (id),
    title         varchar(150) NOT NULL,
    content       text         NOT NULL CHECK (length(content) <= 5000),
    priority      varchar(9)   NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('NORMAL', 'IMPORTANT', 'URGENT')),
    published_at  timestamptz  NOT NULL DEFAULT now(),
    expires_at    timestamptz,
    created_at    timestamptz  NOT NULL DEFAULT now(),
    updated_at    timestamptz  NOT NULL DEFAULT now(),
    CHECK (expires_at IS NULL OR expires_at > published_at)
);
CREATE INDEX announcements_course_idx ON announcements (course_id, published_at DESC);

-- 520_engagement.sql
CREATE TABLE point_transactions (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id   integer      NOT NULL REFERENCES users (id),
    activity     varchar(25)  NOT NULL,
    source_type  varchar(30)  NOT NULL,
    source_id    integer      NOT NULL,
    course_id    integer      REFERENCES courses (id),
    points       integer      NOT NULL CHECK (points >= 0),
    description  varchar(150) NOT NULL,
    created_at   timestamptz  NOT NULL DEFAULT now(),
    UNIQUE (student_id, activity, source_type, source_id)
);
CREATE INDEX point_transactions_course_idx ON point_transactions (course_id, created_at);

CREATE TABLE learning_days (
    student_id  integer NOT NULL REFERENCES users (id),
    day         date    NOT NULL,
    activities  integer NOT NULL DEFAULT 1,
    PRIMARY KEY (student_id, day)
);

CREATE TABLE streaks (
    student_id          integer PRIMARY KEY REFERENCES users (id),
    current_streak      integer NOT NULL DEFAULT 0,
    longest_streak      integer NOT NULL DEFAULT 0,
    last_activity_date  date
);

-- 530_badges_seed.sql
CREATE TABLE badges (
    id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code            varchar(30)  NOT NULL UNIQUE,
    name            varchar(60)  NOT NULL,
    description     varchar(200) NOT NULL,
    icon            varchar(30)  NOT NULL,     -- lucide icon name
    criteria_type   varchar(30)  NOT NULL,
    criteria_value  integer      NOT NULL
);
CREATE TABLE student_badges (
    student_id  integer     NOT NULL REFERENCES users (id),
    badge_id    integer     NOT NULL REFERENCES badges (id),
    earned_at   timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, badge_id)
);
INSERT INTO badges (code, name, description, icon, criteria_type, criteria_value) VALUES
    ('FIRST_STEP',        'First Step',        'Complete your first learning activity.',          'footprints',     'ACTIVITY_COUNT',        1),
    ('SEVEN_DAY_LEARNER', 'Seven-Day Learner', 'Learn 7 days in a row.',                          'flame',          'STREAK_DAYS',           7),
    ('QUIZ_MASTER',       'Quiz Master',       'Score 80% or more in 3 released results.',        'trophy',         'RESULTS_AT_LEAST_80',   3),
    ('COURSE_EXPLORER',   'Course Explorer',   'Be active in 2 courses.',                         'compass',        'ACTIVE_COURSES',        2),
    ('IMPROVING_STUDENT', 'Improving Student', 'Improve a course result by 10 points or more.',  'trending-up',    'RESULT_IMPROVED_BY',   10),
    ('FLASHCARD_FAN',     'Flashcard Fan',     'Review flashcards on 10 different days.',         'layers',         'FLASHCARD_DAYS',       10);

-- 540_pricing_cart.sql
CREATE TABLE course_pricing (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id   integer       NOT NULL REFERENCES courses (id),
    period      char(7)       NOT NULL CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),   -- 'YYYY-MM'
    price       numeric(10,2) NOT NULL CHECK (price >= 0),
    currency    char(3)       NOT NULL DEFAULT 'LKR' CHECK (currency = 'LKR'),
    is_active   boolean       NOT NULL DEFAULT true,
    created_at  timestamptz   NOT NULL DEFAULT now(),
    UNIQUE (course_id, period)
);
CREATE TABLE carts (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id  integer     NOT NULL UNIQUE REFERENCES users (id),
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE cart_items (
    id                 integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cart_id            integer       NOT NULL REFERENCES carts (id) ON DELETE CASCADE,
    course_pricing_id  integer       NOT NULL REFERENCES course_pricing (id),
    price_snapshot     numeric(10,2) NOT NULL,
    added_at           timestamptz   NOT NULL DEFAULT now(),
    UNIQUE (cart_id, course_pricing_id)
);

-- 550_registrations_payments.sql
CREATE SEQUENCE payment_reference_seq;
CREATE TABLE payments (
    id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id        integer       NOT NULL REFERENCES users (id),
    reference         varchar(20)   NOT NULL UNIQUE,      -- REG-2026-00125
    amount            numeric(10,2) NOT NULL CHECK (amount >= 0),
    currency          char(3)       NOT NULL DEFAULT 'LKR',
    status            varchar(13)   NOT NULL DEFAULT 'AWAITING_SLIP' CHECK (status IN ('AWAITING_SLIP', 'PENDING', 'APPROVED', 'REJECTED')),
    payment_method    varchar(15)   CHECK (payment_method IN ('BANK_TRANSFER', 'ONLINE_TRANSFER', 'CASH_DEPOSIT')),
    payment_date      date,
    note              varchar(300),
    submitted_at      timestamptz,
    verified_at       timestamptz,
    verified_by       integer       REFERENCES users (id),
    rejection_reason  varchar(500),
    created_at        timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX payments_status_idx ON payments (status, submitted_at);
CREATE INDEX payments_student_idx ON payments (student_id, created_at DESC);

CREATE TABLE course_registrations (
    id                 integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id         integer       NOT NULL REFERENCES users (id),
    course_id          integer       NOT NULL REFERENCES courses (id),
    course_pricing_id  integer       NOT NULL REFERENCES course_pricing (id),
    period             char(7)       NOT NULL,
    price              numeric(10,2) NOT NULL,
    payment_id         integer       NOT NULL REFERENCES payments (id),
    status             varchar(17)   NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (status IN ('PENDING_PAYMENT', 'PAYMENT_SUBMITTED', 'ACTIVE', 'REJECTED', 'CANCELLED')),
    created_at         timestamptz   NOT NULL DEFAULT now(),
    updated_at         timestamptz   NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX course_registrations_one_live ON course_registrations (student_id, course_id, period) WHERE status <> 'CANCELLED';
CREATE INDEX course_registrations_payment_idx ON course_registrations (payment_id);

CREATE TABLE payment_slips (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    payment_id   integer     NOT NULL REFERENCES payments (id),
    file_id      integer     NOT NULL REFERENCES stored_files (id),
    uploaded_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE payment_history (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    payment_id  integer      NOT NULL REFERENCES payments (id),
    action      varchar(15)  NOT NULL CHECK (action IN ('CREATED', 'SLIP_UPLOADED', 'APPROVED', 'REJECTED', 'CANCELLED')),
    by_user     integer      NOT NULL REFERENCES users (id),
    reason      varchar(500),
    at          timestamptz  NOT NULL DEFAULT now()
);

-- 560_exam_reminders.sql
CREATE TABLE exam_reminders (
    exam_id  integer     PRIMARY KEY,      -- M3 exam id (no FK: M5 never depends on M3 tables)
    sent_at  timestamptz NOT NULL DEFAULT now()
);
```

Reference format (inside the checkout transaction):
`'REG-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('payment_reference_seq')::text, 5, '0')` → `REG-2026-00001`. The sequence never resets, so a reference is unique forever.

Dev data (`Sql/dev/540_m5_sample_pricing.sql`): pricing for SCI-101 and MAT-101 for the current and next month from `courses.price_lkr`, using `to_char(now(), 'YYYY-MM')` and `to_char(now() + interval '1 month', 'YYYY-MM')` and `ON CONFLICT (course_id, period) DO NOTHING`.

## 6. API (routes owned by M5)

Full shapes: [`API_CONTRACT.md`](API_CONTRACT.md) §10.

| Area | Routes |
|---|---|
| Notifications | `GET /notifications` ✅ (extend), `GET /notifications/unread-count`, `POST /notifications/{id}/read` ✅, `POST /notifications/read-all` ✅, `DELETE /notifications/{id}`, `GET/PUT /notifications/preferences` |
| Announcements | `GET/POST /announcements`, `GET/PUT/DELETE /announcements/{id}` |
| Engagement | `GET /me/engagement`, `GET /me/points/history`, `GET /me/streak`, `GET /me/badges`, `GET /courses/{courseId}/leaderboard`, `GET /lecturer/courses/{courseId}/engagement`, `GET /admin/engagement/overview` |
| Catalogue & pricing | `GET /catalog/courses`, `GET /catalog/courses/{courseId}`, `GET/POST /courses/{courseId}/pricing`, `PUT /pricing/{id}` |
| Cart & registration | `GET/DELETE /cart`, `POST /cart/items`, `DELETE /cart/items/{id}`, `POST /registrations/checkout`, `GET /me/registrations`, `POST /registrations/{id}/cancel`, `GET /payments/bank-details` |
| Payments | `POST /payments/{paymentId}/slip`, `GET /me/payments`, `GET /me/payments/{id}`, `GET /payments/{paymentId}/slips/{slipId}/download`, `GET /admin/payments`, `GET /admin/payments/{id}`, `POST /admin/payments/{id}/approve`, `POST /admin/payments/{id}/reject`, `/lecturer/payments…` (same, if enabled) |

Access rules: `/catalog` is public (`[AllowAnonymous]`; `myStatus` only when signed in). Student routes use only `User.GetUserId()`; another student's payment, slip or registration → `404`. Verifiers are checked by role **and**, for lecturers, by ownership of every course in the payment.

## 7. Pages and dashboard cards

| Route | Role | Page |
|---|---|---|
| `/notifications` ✅ (extend) | all | tabs, category chips, day groups, settings panel |
| `/announcements` | all | list, priority badges, form for lecturer/admin |
| `/student/register-courses`, `/student/register-courses/:courseId` (new) | student | marketplace, course details |
| `/student/cart` | student | cart → checkout → bank instructions |
| `/student/payments`, `/student/payments/:paymentId` (new) | student | list, status timeline, re-submit |
| `/student/achievements`, `/student/leaderboard` | student | XP, streak, badges; leaderboard |
| `/lecturer/payments` (new, only if enabled) | lecturer | verification for own courses |
| `/admin/payments`, `/admin/payments/:paymentId` (new), `/admin/engagement` | admin | verification; engagement overview |

Dashboard cards to make real (contract §12): hero ring, KPI streak, study heatmap (student); notifications/announcements (all); pending payments in "Needs attention" (admin). Move each from `modules/dashboard/live.tsx` into `modules/engagement/widgets.tsx` with the same `id`.

## 8. Rules (pure classes with unit tests)

| Rule | Definition |
|---|---|
| XP | from the constants in contract §5.4 (+5 lesson, +10 practice, +5 flashcards, 0 tutor question, +15 exam, +10 study-plan item, +5 recommendation); 7-day streak bonus +30 once per streak (`activity = STREAK_7`, `source_type = STREAK`, `source_id` = streak start date as `yyyyMMdd`) |
| Level | `floor(xp / 100) + 1`; progress = `xp % 100` of 100 |
| Streak | activity today and last day = yesterday → +1; same day → unchanged; older or none → 1; `longest = max(longest, current)`. Only `RecordActivityAsync` counts; logging in alone never counts. Days use Sri Lanka time (`Asia/Colombo`) |
| Badges | `ACTIVITY_COUNT`: rows in `point_transactions`; `STREAK_DAYS`: `current_streak`; `RESULTS_AT_LEAST_80`: rows in `v_exam_results` with `percentage ≥ 80`; `ACTIVE_COURSES`: ACTIVE `enrollments`; `RESULT_IMPROVED_BY`: newest result in a course minus the previous one in the same course (`v_exam_results`) ≥ 10 points; `FLASHCARD_DAYS`: `point_transactions` rows with activity `FLASHCARDS_REVIEWED` (one per set per day). Badge progress (`2/3`) uses the same numbers |
| Leaderboard | sum of `point_transactions.points` with that `course_id` in the period (WEEK = last 7 days, MONTH = last 30 days, ALL); top 20; display name "First L."; ACTIVE students only |
| Notification email | send when `request.Email` and (preference row says email on, or no row and the category's default is on); SECURITY always |

## 9. Build steps (guide section 26 order, one PR per step)

### Step 1: Notification service v2 (early: every module uses it)
- [ ] Migration `500_notifications_v2.sql`.
- [ ] Implement `NotifyAsync(userId, NotificationRequest)`, `NotifyManyAsync`, `NotifyCourseStudentsAsync` (one `INSERT … SELECT` over ACTIVE `enrollments`); the old `NotifyAsync(userId, title, message, link)` keeps working (category `SYSTEM`).
- [ ] Preferences: skip in-app when disabled (never for SECURITY); email by the rule in §8 through `EmailQueue` (in-memory channel; a restart may lose unsent emails, which is acceptable for this project). Emails never contain marks or another person's data.
- [ ] Tell the team "Notifications v2 is in dev" (M1 step 7 and M3/M4 notifications wait for this).

### Step 2: Notification centre UI and preferences
- [ ] Extend `GET /notifications` (category, unreadOnly, paging; keep `items` and `unread`), add `unread-count`, `DELETE`, preferences GET/PUT.
- [ ] Frontend `/notifications`: tabs All / Unread, category chips with icons, grouped by day, click → mark read + go to link, "Mark all read". Settings panel: category × (In-app, Email) toggles; SECURITY locked with a lock icon.
- [ ] Bell: poll `unread-count` every 60 s (pause while the tab is hidden), dropdown with the latest 5.

### Step 3: Announcements
- [ ] Migration `510_announcements.sql`; endpoints (contract §10.3). Lecturer only for own courses (`IsCourseLecturerAsync`); `courseId = null` only for admin. Notify (`ANNOUNCEMENT`): course → ACTIVE students; platform → all ACTIVE students. IMPORTANT/URGENT + `sendEmail` → email.
- [ ] Frontend `/announcements`: list with priority badges (URGENT red with icon + text), course filter; form (own courses only, priority, expiry, email toggle), edit/delete. Dashboard card shows the latest 3.

### Step 4: Pricing and marketplace
- [ ] Migration `540_pricing_cart.sql`; dev pricing (§5). Pricing endpoints (owner, admin). `PricingEditor` component for M2's course page (agree the tab with the lead).
- [ ] Catalogue: PUBLISHED courses with ≥ 1 active period from the current month on; `myStatus` when signed in.
- [ ] Frontend `/student/register-courses` (search, subject filter, cards with period select, price, "Add to cart" / "In cart" / "Active") and `/student/register-courses/:courseId` (details, topic list).

### Step 5: Cart and checkout
- [ ] Cart endpoints; `price_snapshot` on add; `priceChanged` when the current price differs; `409 duplicate` rules (contract §10.5).
- [ ] `POST /registrations/checkout` in **one transaction**: lock the cart (`SELECT … FOR UPDATE`) → `409` if empty or a price changed → payment (`AWAITING_SLIP`, reference) → one `PENDING_PAYMENT` registration per item → history `CREATED` → empty the cart. Bank details from `.env` (`PAYMENT_BANK_NAME`, `PAYMENT_ACCOUNT_NAME`, `PAYMENT_ACCOUNT_NUMBER`, `PAYMENT_BRANCH`; add fake values to `.env.example`).
- [ ] Frontend `/student/cart`: items, remove, total, "Proceed" → bank instructions (amount, **reference in large text with a copy button**, "Upload slip now"). "My registrations" list.

### Step 6: Payment slip upload
- [ ] Migration `550_registrations_payments.sql`. `POST /payments/{id}/slip` (`IFileStorage` `PAYMENT_SLIP`; amount must equal; date not in the future) when `AWAITING_SLIP` or `REJECTED` → `PENDING`, registrations → `PAYMENT_SUBMITTED`, history `SLIP_UPLOADED`, notify verifiers (`PAYMENT`: all admins, plus the course lecturers if enabled).
- [ ] `GET /me/payments`, `GET /me/payments/{id}`, slip download.
- [ ] Frontend `/student/payments` (status chips with text) and `/student/payments/:paymentId` (timeline, slip preview, re-submit form when rejected). Cancel a PENDING_PAYMENT or REJECTED registration.

### Step 7: Verification and enrolment activation
- [ ] Admin endpoints; lecturer endpoints only with `PAYMENT_LECTURER_VERIFY=true` and every registration in own courses (else `403`; route hidden when off).
- [ ] Approve in **one transaction**: `SELECT … FOR UPDATE`, must be `PENDING` (`409 invalid_state`) → payment APPROVED + verifier → registrations ACTIVE → `IEnrollmentService.ActivateAsync(studentId, courseId, "PAYMENT")` per course (same connection/transaction) → history → commit → notify student (`PAYMENT`, email) → `IActivityLogger`. Reject: reason 5–500, registrations REJECTED, history, notify.
- [ ] Frontend `/admin/payments` (counters, table oldest PENDING first) and `/admin/payments/:paymentId` (slip inline, details, Approve / Reject with reason dialog). Admin "Needs attention" shows pending payments.

### Step 8: Engagement engine
- [ ] Migrations `520_engagement.sql`, `530_badges_seed.sql`. Real `EngagementService.RecordActivityAsync` (contract §5.4 incl. `courseId`): insert point transaction with `ON CONFLICT DO NOTHING` (if nothing inserted, stop: already counted) → upsert `learning_days` → streak (§8) → 7-day bonus → badge checks → notify `ACHIEVEMENT` per new badge. Replace the lead's no-op stub registration.
- [ ] `EngagementResultsHandler` → QUIZ_MASTER and IMPROVING_STUDENT checks for the released students (from `v_exam_results`).
- [ ] `/me/engagement`, `/me/points/history`, `/me/streak`, `/me/badges`.
- [ ] Frontend `/student/achievements`: XP + level bar, streak flame, 12-week heatmap, badge grid (earned in colour with date; locked grey with "2/3"), points history. Make the hero ring, KPI streak and study heatmap real.

### Step 9: Leaderboard and overviews
- [ ] `GET /courses/{courseId}/leaderboard` (§8; no marks, emails or numbers). `/lecturer/courses/{courseId}/engagement`, `/admin/engagement/overview`.
- [ ] Frontend `/student/leaderboard` (course select, period tabs, top-3 podium, list, "You" row) and `/admin/engagement` (KPIs and simple charts, `docs/DESIGN.md`).

### Step 10: Exam reminders
- [ ] Migration `560_exam_reminders.sql`. `ExamReminderService` every 15 min: rows in `v_upcoming_exams` with `starts_at` between now + 23 h and now + 25 h and no `exam_reminders` row → `NotifyCourseStudentsAsync(courseId, EXAM, email)` → insert `exam_reminders` (`ON CONFLICT DO NOTHING` first, notify only if inserted, so two app instances never send twice).

### Step 11: Testing (record in `docs/testing/m5-results.md`)
- [ ] Unit tests in `backend/LearnX.Tests/Engagement/`: streak, level, badge rules, reference format.
- [ ] Full flow: cart → checkout → slip → approve → course appears in `/courses` → notification + email in Mailpit (http://localhost:8025).

### Step 12: UML + Figma
- [ ] Use case; class diagram; sequences: payment, result notification; activity: payment; component view; registration & payment state machine. Save in `docs/uml/m5/`.

## 10. Security checklist

| # | Test | Expected |
|---|---|---|
| 1 | Student calls approve/reject | `403` |
| 2 | Lecturer approves a payment for another lecturer's course, or the feature is off | `403` |
| 3 | Student B opens or downloads student A's payment or slip | `404` |
| 4 | Approve twice, or approve a REJECTED payment | `409 invalid_state` |
| 5 | Student sends `status: "ACTIVE"` in any request | ignored |
| 6 | Wrong amount, future date | `400` |
| 7 | `.exe` renamed `.png`; 8 MB slip (limit 5 MB) | `415`; `413` |
| 8 | Lecturer posts to another lecturer's course | `403` |
| 9 | Same activity recorded twice | XP once |
| 10 | Logging in alone | no streak change |
| 11 | Leaderboard response | no marks, emails or student numbers |
| 12 | Two checkouts at the same time from two tabs | one payment, cart emptied once |

## 11. Edge cases to agree with the team

- Monthly pricing: approval makes the enrolment ACTIVE; ending access when the month is over is **not** in scope (the enrolment stays ACTIVE until an admin cancels it). Say this in the demo if asked.
- A course price change never changes an existing registration (price saved per registration).
- A student already ACTIVE in a course (for example by admin enrolment) cannot add it to the cart (`409 duplicate`).

## 12. Demo script

Student browses the marketplace (SCI-101 shows "Active" because the demo student is already enrolled) → adds MAT-101 for this month → checkout shows the price and `REG-2026-00001` → uploads the slip → admin sees it in "Needs attention", opens the slip, approves → student gets a notification + email, the courses appear in "My courses" → student completes a lesson and a quiz → XP and streak go up, "First Step" badge pops → lecturer posts an URGENT announcement → course leaderboard.

## 13. Instructions for your AI agent

> Module: M5 Engagement, communication & course registration. Read `docs/plan/README.md`, `docs/plan/ARCHITECTURE.md`, `docs/plan/API_CONTRACT.md` (§1–5, §10–13) and `docs/plan/M5-engagement.md`.
> Work through the build steps in order, one step per PR; step 1 first because every module uses notifications. Keep the existing notification endpoints and the old `NotifyAsync` signature working. Use the exact routes, types, status values and SQL from these files. The browser can never set a payment, registration or enrolment status; approval is one transaction and activates enrolment only through `IEnrollmentService`. Verifiers are checked by role **and** course ownership. Slips only through `IFileStorage`. XP is idempotent and never mixed with marks. New SQL only in `Sql/5xx_*.sql`; never write another module's tables. Rules in pure classes with unit tests. Run `dotnet build -warnaserror`, `dotnet test`, `npm run lint`, `npm run build` after each step, then stop and show me the diff.
