# M3: Assessment & examination

> "TEST ME" — question bank, AI question drafts (lecturer-approved), exam builder & scheduling, online exam with server-side timer and autosave, automatic + manual marking, handwritten uploads, results (DRAFT → VERIFIED → RELEASED) with feedback, exam integrity analytics, past papers.

**Owner:** M3 member · **Code:** `backend/LearnX.Api/Modules/Assessment/`, `frontend/src/modules/assessment/` · **Migrations:** `300–399`
**Read first:** `docs/plan/README.md`, `docs/plan/API_CONTRACT.md` (sections 1–5, 8, 11–13).

## 1. Status

Nothing built yet. All M3 pages exist as "Coming soon" with feature lists. Demo data already has courses SCI-101 / MAT-101 with topics and an enrolled demo student, so you can start without waiting for anyone.

## 2. What M3 owns and does not own

| Owns | Does not own |
|---|---|
| Official question bank, exams, attempts, answers, uploads, marks, results, feedback, attempt events, past papers | Student practice questions (M2, self-study, not official) |
| Deterministic marking; result verification and release | Topic analytics, weak topics, recommendations (M4 reads your views) |
| Views `v_question_outcomes`, `v_exam_results`, `v_upcoming_exams` for M4 | Notifications delivery, XP (M5 — you only call the services) |

**Rules that must never break:** correct answers never reach the student's browser before release; the backend owns time; students never send marks; AI never decides official marks; the system never says "cheated".

## 3. Tables

```sql
-- 300_question_bank.sql
CREATE TABLE questions (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_id     integer NOT NULL REFERENCES courses (id),
  topic_id      integer NOT NULL REFERENCES course_topics (id),
  question_type varchar(12) NOT NULL CHECK (question_type IN ('MCQ','TRUE_FALSE','FILL_BLANK','SHORT_ANSWER','STRUCTURED','ESSAY')),
  difficulty    varchar(6)  NOT NULL CHECK (difficulty IN ('EASY','MEDIUM','HARD')),
  marks         numeric(5,2) NOT NULL CHECK (marks > 0),
  language      varchar(2)  NOT NULL DEFAULT 'EN' CHECK (language IN ('EN','SI','BI')),
  question_text text NOT NULL,
  correct_answer varchar(5),            -- TRUE / FALSE
  accepted_answers jsonb,               -- FILL_BLANK
  model_answer  text,                   -- marking guide
  explanation   text,
  status        varchar(8) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','APPROVED','REJECTED','ARCHIVED')),
  source        varchar(6) NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('MANUAL','AI')),
  reject_reason varchar(500),
  version       integer NOT NULL DEFAULT 1,
  created_by    integer NOT NULL REFERENCES users (id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX questions_filter_idx ON questions (course_id, topic_id, status, question_type, difficulty);
CREATE TABLE question_options (id int identity PK, question_id int REFERENCES questions ON DELETE CASCADE,
  option_text varchar(500) NOT NULL, is_correct boolean NOT NULL, order_no int NOT NULL);
CREATE TABLE question_versions (question_id int REFERENCES questions, version int, content jsonb NOT NULL,
  created_by int REFERENCES users, created_at timestamptz DEFAULT now(), PRIMARY KEY (question_id, version));

-- 310_exams.sql
CREATE TABLE exams (id int identity PK, course_id int NOT NULL REFERENCES courses, title varchar(150), description text,
  instructions text, exam_type varchar(7) CHECK (exam_type IN ('QUIZ','MIDTERM','FINAL','MOCK')),
  duration_minutes int CHECK (duration_minutes BETWEEN 1 AND 300), allowed_attempts int DEFAULT 1,
  shuffle_questions boolean, shuffle_options boolean, allow_handwritten_upload boolean, pass_percentage numeric(5,2),
  starts_at timestamptz, ends_at timestamptz,
  status varchar(9) DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','SCHEDULED','CANCELLED','ARCHIVED')),
  cancel_reason varchar(500), reminder_sent_at timestamptz, created_by int, created_at, updated_at);
CREATE TABLE exam_questions (exam_id int REFERENCES exams ON DELETE CASCADE, question_id int REFERENCES questions,
  order_no int NOT NULL, marks numeric(5,2) NOT NULL, PRIMARY KEY (exam_id, question_id));

-- 320_attempts.sql
CREATE TABLE exam_attempts (id int identity PK, exam_id int REFERENCES exams, student_id int REFERENCES users,
  attempt_no int, started_at timestamptz NOT NULL, expires_at timestamptz NOT NULL, submitted_at timestamptz,
  status varchar(14) CHECK (status IN ('IN_PROGRESS','SUBMITTED','AUTO_SUBMITTED')),
  question_order jsonb NOT NULL,   -- [questionId,...] as shown
  option_order jsonb NOT NULL,     -- { questionId: [optionId,...] }
  UNIQUE (exam_id, student_id, attempt_no));
CREATE UNIQUE INDEX one_open_attempt ON exam_attempts (exam_id, student_id) WHERE status = 'IN_PROGRESS';
CREATE TABLE attempt_answers (attempt_id int REFERENCES exam_attempts ON DELETE CASCADE, question_id int REFERENCES questions,
  selected_option_id int, answer_text text, flagged boolean DEFAULT false, saved_at timestamptz,
  auto_marks numeric(5,2), marks_awarded numeric(5,2), feedback text, marked_by int, marked_at timestamptz,
  PRIMARY KEY (attempt_id, question_id));
CREATE TABLE attempt_uploads (id int identity PK, attempt_id int REFERENCES exam_attempts, question_id int,
  file_id int REFERENCES stored_files, uploaded_at timestamptz DEFAULT now());

-- 330_results.sql
CREATE TABLE results (id int identity PK, attempt_id int UNIQUE REFERENCES exam_attempts, score numeric(7,2),
  total_marks numeric(7,2), percentage numeric(5,2), objective_correct int, objective_incorrect int,
  status varchar(8) DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','VERIFIED','RELEASED')), overall_feedback text,
  verified_by int, verified_at timestamptz, released_by int, released_at timestamptz, updated_at timestamptz);

-- 340_attempt_events.sql
CREATE TABLE attempt_events (id bigint identity PK, attempt_id int REFERENCES exam_attempts ON DELETE CASCADE,
  event_type varchar(12) CHECK (event_type IN ('START','VIEW','SAVE','CHANGE','FLAG','UNFLAG','FOCUS_LOST','FOCUS_BACK','SUBMIT','AUTO_SUBMIT')),
  question_id int, client_at timestamptz, server_at timestamptz DEFAULT now(), metadata jsonb);  -- metadata ≤ 200 bytes

-- 350_past_papers.sql
CREATE TABLE past_papers (id int identity PK, course_id int REFERENCES courses, title varchar(150), year int, term varchar(30),
  language varchar(2), file_id int REFERENCES stored_files, scheme_file_id int REFERENCES stored_files, scheme_visible boolean DEFAULT false,
  status varchar(10) CHECK (status IN ('DRAFT','PUBLISHED','ARCHIVED')), uploaded_by int, uploaded_at timestamptz DEFAULT now());

-- 390_views_for_m4.sql : exactly the columns in API_CONTRACT.md section 4.3
```

## 4. Build steps (in order)

### Step 1: Question bank CRUD
- [ ] Migration 300. `QuestionsController`: list with filters + paging, get, create, edit (save version), status change (reject needs a reason), bulk status, delete (only unused DRAFT/REJECTED), versions.
- [ ] Validation per type (contract 8.1): MCQ 2–6 options exactly one correct; TRUE_FALSE needs `correctAnswer`; FILL_BLANK 1–5 accepted answers; topic must belong to the course.
- [ ] Frontend `/lecturer/questions`: course picker, filter bar (topic, type, difficulty, status, language, search), table with status chips, bulk approve/archive, editor drawer (type-specific fields, live preview), version history.
- [ ] Activity log: question created / approved / rejected / archived.

### Step 2: AI question drafts (after the lead's `IAiService`; use `MockAiProvider` until then)
- [ ] `POST /courses/{id}/questions/ai-generate`. Prompt includes course title, topic name, type, difficulty, count, language and optional focus; optionally topic material text from M2 sections (`ReferenceText`). Ask for strict JSON; validate each item; save valid ones as `DRAFT`, `source = AI`; report rejected count.
- [ ] Frontend `/lecturer/questions/ai`: form → generated cards with "Approve", "Edit", "Reject" per question, "Approve all valid". Violet AI accent; label "AI draft — review before use".

### Step 3: Exam builder and scheduling
- [ ] Migration 310. Exam CRUD (DRAFT only edits), set questions (APPROVED, same course), `suggest` (difficulty distribution, random selection, report shortage), schedule / unschedule / cancel.
- [ ] Notify ACTIVE students on schedule and cancel (`EXAM`, email) via `NotifyCourseStudentsAsync`.
- [ ] Frontend `/lecturer/exams`: list by status; `/lecturer/exams/:examId`: steps **Details → Questions → Schedule → Review**. Questions step: left = bank with filters, right = exam paper (order, marks, total), "Auto-pick by difficulty" dialog (30/50/20 sliders).

### Step 4: Online exam (student)
- [ ] Migration 320. `/me/exams`, `/me/exams/{id}`, start/resume attempt (transaction; check ACTIVE enrolment, phase OPEN, attempts left; save shuffled orders), get attempt, autosave answer, submit (lock; objective marking; create DRAFT result), events, uploads.
- [ ] `AttemptExpiryService` (`BackgroundService`, every 60 s): IN_PROGRESS with `expires_at < now() - 30s` → mark objective answers, `AUTO_SUBMITTED`, create result. Also auto-submit lazily when an expired attempt is read.
- [ ] Never include `is_correct`, `correct_answer`, `accepted_answers` or `model_answer` in student responses (write a test that checks the JSON).
- [ ] Frontend `/student/exams`: tabs Upcoming / Open / Past with countdowns; exam details page with instructions + "Start" confirm. `/student/exams/:examId/take`: full-screen layout — timer (from `expiresAt - serverNow`, red under 5 min), question area, Previous/Next, navigator grid (Answered / Not answered / Flagged), autosave (on change, debounce 1 s, retry offline queue, "Saved" indicator), submit dialog listing unanswered questions, "Exam submitted" screen. Send events (`VIEW`, `CHANGE`, `FOCUS_LOST` via `visibilitychange`/`blur`) in batches every 10 s.
- [ ] Records `EXAM_SUBMITTED` engagement activity.

### Step 5: Marking and results
- [ ] Migration 330. Auto-marking function (pure, unit-testable): MCQ by option id, TRUE_FALSE exact, FILL_BLANK trimmed, case-insensitive, any accepted answer.
- [ ] Lecturer: attempts list, marking view, save manual marks (0..max), verify, release (transaction → after commit: notify `RESULT` + email, call `IResultsReleasedHandler`s with released student and result ids).
- [ ] Student: `/me/results`, `/me/results/{id}` (RELEASED only).
- [ ] Frontend `/lecturer/marking`: exam picker → attempts table (pending manual marks first) → `/lecturer/marking/:attemptId`: answer + model answer + uploaded files side by side, marks input, feedback, "Save & next". Results page with stats + Verify/Release buttons (confirm dialogs).
- [ ] Frontend `/student/results` list + `/student/results/:resultId`: score ring, objective correct/incorrect, per-question review with explanation and feedback, topic tags, link "See what to study next" → `/student/progress`.

### Step 6: Views for M4
- [ ] `390_views_for_m4.sql` with `v_question_outcomes`, `v_exam_results`, `v_upcoming_exams` exactly as in the contract. Tell the M4 owner and the lead when merged (M4 drops its dev tables).

### Step 7: Exam integrity analytics
- [ ] Migration 340 (if not done in step 4). `GET /exams/{id}/integrity` with the rule in contract 8.5 (thresholds in `appsettings.json`), `GET /attempts/{id}/events` timeline.
- [ ] Frontend: "Integrity" tab in the lecturer exam page: table (student, focus losses, answer changes, fast answers, indicator chip "Normal" / "Review recommended"), click → event timeline. Text: "Unusual activity for review. This is not proof of cheating."

### Step 8: Past papers
- [ ] Migration 350. Endpoints in contract 8.6 using `IFileStorage` (`PAST_PAPER`).
- [ ] Frontend `/student/past-papers`: filter by course and year, open PDF; lecturer upload/manage inside the course page or a "Past papers" tab.

### Step 9: Security and testing (record in `docs/testing/m3-results.md`)
- [ ] Student B opens student A's attempt or result id → `404`.
- [ ] Student starts an exam before `startsAt`, after `endsAt`, twice when `allowedAttempts = 1` → `409`.
- [ ] Change the clock in the browser → expiry unchanged; answer saved after expiry → `409 attempt_closed`.
- [ ] Student sends `marksAwarded` or `status` in any request → ignored/`403`.
- [ ] Network tab during an exam: no `isCorrect`, `correctAnswer`, `acceptedAnswers`, `modelAnswer`.
- [ ] Lecturer A opens lecturer B's question/exam/attempt → `403`/`404`.
- [ ] Upload `.exe` as `.png` → `415`; 15 MB → `413`; download another student's upload → `404`.
- [ ] AI generation with malformed JSON from the provider → nothing saved, clear message.
- [ ] Auto-marking unit tests: each type, empty answer, extra spaces/case for FILL_BLANK.

### Step 10: UML + Figma (guide sections 14–21)
- [ ] Use case; class diagram; sequences: Online examination, AI question generation, Handwritten submission; activity: Exam lifecycle. Save in `docs/uml/m3/`.

## 5. Pages (routes already exist; new ones marked)

| Route | Role |
|---|---|
| `/student/exams`, `/student/exams/:examId/take` (new) | student |
| `/student/results`, `/student/results/:resultId` (new) | student |
| `/student/past-papers` | student |
| `/lecturer/questions`, `/lecturer/questions/ai` | lecturer |
| `/lecturer/exams`, `/lecturer/exams/:examId` (new) | lecturer |
| `/lecturer/marking`, `/lecturer/marking/:attemptId` (new) | lecturer |

Dashboard widgets to make real: "Upcoming exams" (student), "Today" timeline exam items, lecturer hero "marked %" and "Needs marking".

## 6. Demo script

Lecturer generates 5 AI MCQs on Electricity → approves 4, edits 1 → builds "Science Quiz 1" (auto-pick 30/50/20) + 1 essay → schedules it (students notified) → student takes it (timer, navigator, flag, autosave, switch tab once) → submits → MCQs marked at once → lecturer marks the essay, verifies, releases → student sees result + feedback → integrity tab shows "Normal" / "Review recommended" → M4 shows Electricity as weak.

## 7. Instructions for your AI agent

> Module: M3 Assessment & examination. Read `docs/plan/README.md`, `docs/plan/API_CONTRACT.md` (sections 1–5, 8, 11–13) and this file.
> Work through the build steps in order, one step per PR. Use the exact routes, types and status values from the contract. Every endpoint: role + course ownership/enrolment check; student identity only from `User.GetUserId()`. Correct answers must never be in a student response before release; the backend owns all timing; students never send marks; AI output is always a DRAFT. Files only through `IFileStorage`. Notifications through `INotificationService`, XP through `IEngagementService`. New SQL only in `Sql/3xx_*.sql`. Put marking logic in a pure class with unit tests. Run `dotnet build -warnaserror`, `npm run lint`, `npm run build` after each step and stop.
