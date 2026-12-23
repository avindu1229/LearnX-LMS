# M3: Assessment & examination

> **Note:** this is the plan from before the code was written, so some file names here are different now. For today's files, see [CODE_MAP.md](../CODE_MAP.md).

> **"TEST ME."** Official question bank, AI question drafts (always reviewed by the lecturer), exam builder and scheduling, online exam with a server-side timer and autosave, automatic and manual marking, handwritten uploads, results (DRAFT → VERIFIED → RELEASED) with feedback, exam integrity analytics, past papers.

**Owner:** M3 member · **Backend:** `backend/LearnX.Api/Modules/Assessment/` · **Frontend:** `frontend/src/modules/assessment/` · **Migrations:** `300–399`
**Read first:** [`README.md`](README.md), [`ARCHITECTURE.md`](ARCHITECTURE.md), [`API_CONTRACT.md`](API_CONTRACT.md) §1–5, §8, §11–13, and the M3 guide PDF.

---

## 1. Main responsibilities

| Area | M3 is responsible for |
|---|---|
| Question bank | Official questions per course and topic, six types, difficulty, marks, language; DRAFT → APPROVED / REJECTED / ARCHIVED; version history |
| AI drafts | AI-generated questions saved only as DRAFT with `source = AI`; the lecturer approves, edits or rejects each one |
| Exams | Builder (details, questions, auto-pick by difficulty), scheduling, cancelling, notifications to enrolled students |
| Online exam | Start/resume, per-attempt shuffling, autosave, flags, server-owned timer, submit, automatic submit on expiry, handwritten uploads |
| Marking | Deterministic automatic marking for MCQ, TRUE_FALSE, FILL_BLANK; manual marking with feedback for the rest |
| Results | DRAFT → VERIFIED → RELEASED; students see only RELEASED results; release tells M4 and M5 |
| Integrity | Attempt event log and a "Review recommended" indicator (never "cheated") |
| Past papers | Upload, publish, archive, protected download, optional marking scheme |
| Data for M4 | Views `v_question_outcomes`, `v_exam_results`, `v_upcoming_exams` (`390_views_for_m4.sql`) |

**M3 does not own:** student practice questions (M2, self-study only), topic analytics, weak topics and recommendations (M4 reads your views), sending notifications/emails and XP (M5; you only call `INotificationService` and `IEngagementService`), file storage (lead; you call `IFileStorage`).

**Rules that must never break**
1. Correct answers (`is_correct`, `correct_answer`, `accepted_answers`, `model_answer`) never reach a student's browser before the result is RELEASED.
2. The backend owns time. The browser only displays `expiresAt - serverNow`.
3. Students never send marks or statuses. Student identity comes only from `User.GetUserId()`.
4. AI never decides official marks. AI questions are DRAFT until a lecturer approves them.
5. The system never says "cheated". It says "Review recommended".

## 2. How M3 fits with the other modules

| Direction | What |
|---|---|
| M1 → M3 | Signed-in identity and role (`student`, `lecturer`, `admin`) |
| M2 → M3 | Tables `courses` (owner = `courses.lecturer_id`), `course_topics` (topic key), `enrollments` (only `ACTIVE` students sit exams); `CourseAccess.IsCourseLecturerAsync` / `IsEnrolledAsync`; optional `MaterialSearch` text as AI reference |
| Lead → M3 | `IAiService` (`AiFeature.QuestionDraft`), `IFileStorage` (`SUBMISSION`, `PAST_PAPER`), `IResultsReleasedHandler` list |
| M3 → M5 | `INotificationService.NotifyCourseStudentsAsync` (exam scheduled/cancelled, `EXAM`) and `NotifyAsync` (result released, `RESULT`); `IEngagementService.RecordActivityAsync(EXAM_SUBMITTED)` |
| M3 → M4 | The three views in §5 (390). After release, every `IResultsReleasedHandler` is called (M4 recalculates, M5 checks badges) |
| M5 → M3 | M5's reminder job only **reads** `v_upcoming_exams`; it stores "sent" in its own table, never in M3 tables |

## 3. Current status (checked on `dev`)

Nothing built yet. All M3 pages exist as "Coming soon" with feature lists (`frontend/src/modules/assessment/index.tsx`). `backend/LearnX.Api/Modules/Assessment/` has only a README. Demo data already has courses SCI-101 / MAT-101 with topics, and the demo student is enrolled in SCI-101, so you can start without waiting for anyone. Until the lead's Phase 1 stubs exist, call nothing from other modules (leave a `// TODO Phase 1` comment).

## 4. Architecture

### Backend (`Modules/Assessment/`)
| File | Responsibility |
|---|---|
| `QuestionsController.cs` | `/api/courses/{courseId}/questions…`, `/api/questions/{id}…`, AI generate |
| `ExamsController.cs` | `/api/courses/{courseId}/exams`, `/api/exams/{id}…` (builder, suggest, schedule, unschedule, cancel) |
| `StudentExamsController.cs` | `/api/me/exams…`, `/api/exams/{examId}/attempts`, `/api/attempts/{id}` (get, answers, events, uploads, submit), `/api/me/results…` |
| `MarkingController.cs` | attempts list, marking view, marks, results, verify, release, integrity, events timeline, upload download |
| `PastPapersController.cs` | `/api/courses/{courseId}/past-papers`, `/api/me/past-papers`, `/api/past-papers/{id}…` |
| `AssessmentModels.cs` | request records with validation attributes, response records (match contract §8.1) |
| `QuestionStore.cs`, `ExamStore.cs`, `AttemptStore.cs`, `ResultStore.cs`, `PastPaperStore.cs` | Dapper SQL; transactions for start, submit, release |
| `QuestionValidator.cs` | per-type rules (contract §8.1), used by create, edit and AI import |
| `Marking/AutoMarker.cs` | pure objective marking, no database, unit-tested |
| `Marking/IntegrityRules.cs` | pure integrity rule over a list of events, unit-tested |
| `Marking/ExamPhase.cs` | `UPCOMING`/`OPEN`/`CLOSED` from `startsAt`, `endsAt`, `now` |
| `AiQuestionGenerator.cs` | builds the prompt, calls `IAiService` with `JsonOutput = true`, validates items |
| `AttemptExpiryService.cs` | `BackgroundService`, every 60 s, auto-submits expired attempts |
| `AssessmentOptions.cs` | binds `Assessment` section of `appsettings.json` (integrity thresholds, grace seconds) |

Register stores, `AiQuestionGenerator` and `AddHostedService<AttemptExpiryService>()` in `Program.cs` (one line each, ask the lead).

`appsettings.json` section (defaults):
```json
"Assessment": {
  "SubmitGraceSeconds": 30,
  "UploadGraceMinutes": 10,
  "Integrity": { "FocusLosses": 5, "ChangesPerQuestion": 3, "FastAnswerSeconds": 5, "FastAnswerShare": 0.3, "LongPauseMinutes": 10 }
}
```

### Frontend (`modules/assessment/`)
| File | Responsibility |
|---|---|
| `index.tsx` | routes, sidebar links ("Test me" / "Assess"), widgets |
| `api.ts`, `types.ts` | calls and types exactly as contract §8 |
| `pages/QuestionBankPage.tsx` (+ `QuestionEditor.tsx`, `VersionHistory.tsx`) | `/lecturer/questions` |
| `pages/AiQuestionsPage.tsx` | `/lecturer/questions/ai` |
| `pages/ExamsPage.tsx`, `ExamBuilderPage.tsx` (steps Details → Questions → Schedule → Review, + `IntegrityTab.tsx`, `ResultsTab.tsx`) | `/lecturer/exams`, `/lecturer/exams/:examId` |
| `pages/MarkingPage.tsx`, `MarkAttemptPage.tsx` | `/lecturer/marking`, `/lecturer/marking/:attemptId` |
| `pages/StudentExamsPage.tsx`, `TakeExamPage.tsx` (full screen, no sidebar) | `/student/exams`, `/student/exams/:examId/take` |
| `pages/ResultsPage.tsx`, `ResultDetailPage.tsx` | `/student/results`, `/student/results/:resultId` |
| `pages/PastPapersPage.tsx` | `/student/past-papers` (+ a "Past papers" tab in the lecturer course page through a link) |
| `components/Timer.tsx`, `QuestionNavigator.tsx`, `useAutosave.ts`, `useAttemptEvents.ts` | exam pieces |
| `widgets.tsx` | "Upcoming exams" (student), exam items in "Today", lecturer "marked %" / "Needs marking" (moved from `modules/dashboard/live.tsx` when real) |

## 5. Database

Reads existing tables `users`, `courses`, `course_topics`, `enrollments` and the lead's `stored_files` (`010_files.sql`). Write the new files exactly like this:

```sql
-- 300_question_bank.sql
CREATE TABLE questions (
    id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id        integer      NOT NULL REFERENCES courses (id),
    topic_id         integer      NOT NULL REFERENCES course_topics (id),
    question_type    varchar(12)  NOT NULL CHECK (question_type IN ('MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'STRUCTURED', 'ESSAY')),
    difficulty       varchar(6)   NOT NULL CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    marks            numeric(5,2) NOT NULL CHECK (marks >= 0.5 AND marks <= 100),
    language         varchar(2)   NOT NULL DEFAULT 'EN' CHECK (language IN ('EN', 'SI', 'BI')),
    question_text    text         NOT NULL CHECK (length(question_text) <= 4000),
    correct_answer   varchar(5)   CHECK (correct_answer IN ('TRUE', 'FALSE')),   -- TRUE_FALSE only
    accepted_answers jsonb,                                                      -- FILL_BLANK only: ["...", ...]
    model_answer     text,                                                       -- marking guide (never sent to students)
    explanation      text,
    status           varchar(8)   NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'APPROVED', 'REJECTED', 'ARCHIVED')),
    source           varchar(6)   NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('MANUAL', 'AI')),
    reject_reason    varchar(500),
    version          integer      NOT NULL DEFAULT 1,
    created_by       integer      NOT NULL REFERENCES users (id),
    created_at       timestamptz  NOT NULL DEFAULT now(),
    updated_at       timestamptz  NOT NULL DEFAULT now(),
    CHECK (question_type <> 'TRUE_FALSE' OR correct_answer IS NOT NULL),
    CHECK (question_type <> 'FILL_BLANK' OR jsonb_typeof(accepted_answers) = 'array')
);
CREATE INDEX questions_filter_idx ON questions (course_id, topic_id, status, question_type, difficulty);

CREATE TABLE question_options (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    question_id  integer      NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    option_text  varchar(500) NOT NULL,
    is_correct   boolean      NOT NULL,
    order_no     integer      NOT NULL,
    UNIQUE (question_id, order_no)
);

CREATE TABLE question_versions (
    question_id  integer     NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    version      integer     NOT NULL,
    content      jsonb       NOT NULL,     -- the full QuestionInput before the edit
    created_by   integer     NOT NULL REFERENCES users (id),
    created_at   timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (question_id, version)
);

-- 310_exams.sql
CREATE TABLE exams (
    id                        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id                 integer      NOT NULL REFERENCES courses (id),
    title                     varchar(150) NOT NULL,
    description               text,
    instructions              text         CHECK (length(instructions) <= 4000),
    exam_type                 varchar(7)   NOT NULL CHECK (exam_type IN ('QUIZ', 'MIDTERM', 'FINAL', 'MOCK')),
    duration_minutes          integer      NOT NULL CHECK (duration_minutes BETWEEN 1 AND 300),
    allowed_attempts          integer      NOT NULL DEFAULT 1 CHECK (allowed_attempts BETWEEN 1 AND 5),
    shuffle_questions         boolean      NOT NULL DEFAULT false,
    shuffle_options           boolean      NOT NULL DEFAULT false,
    allow_handwritten_upload  boolean      NOT NULL DEFAULT false,
    pass_percentage           numeric(5,2) CHECK (pass_percentage BETWEEN 0 AND 100),
    starts_at                 timestamptz,
    ends_at                   timestamptz,
    status                    varchar(9)   NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SCHEDULED', 'CANCELLED', 'ARCHIVED')),
    cancel_reason             varchar(500),
    created_by                integer      NOT NULL REFERENCES users (id),
    created_at                timestamptz  NOT NULL DEFAULT now(),
    updated_at                timestamptz  NOT NULL DEFAULT now(),
    CHECK (status <> 'SCHEDULED' OR (starts_at IS NOT NULL AND ends_at > starts_at))
);
CREATE INDEX exams_course_idx ON exams (course_id, status);
CREATE INDEX exams_schedule_idx ON exams (starts_at) WHERE status = 'SCHEDULED';

CREATE TABLE exam_questions (
    exam_id      integer      NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    question_id  integer      NOT NULL REFERENCES questions (id),
    order_no     integer      NOT NULL,
    marks        numeric(5,2) NOT NULL CHECK (marks > 0),
    PRIMARY KEY (exam_id, question_id),
    UNIQUE (exam_id, order_no)
);

-- 320_attempts.sql
CREATE TABLE exam_attempts (
    id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    exam_id         integer     NOT NULL REFERENCES exams (id),
    student_id      integer     NOT NULL REFERENCES users (id),
    attempt_no      integer     NOT NULL,
    started_at      timestamptz NOT NULL DEFAULT now(),
    expires_at      timestamptz NOT NULL,
    submitted_at    timestamptz,
    status          varchar(14) NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'AUTO_SUBMITTED')),
    question_order  jsonb       NOT NULL,   -- [questionId, ...] as shown to this student
    option_order    jsonb       NOT NULL,   -- {"questionId": [optionId, ...]}
    UNIQUE (exam_id, student_id, attempt_no)
);
CREATE UNIQUE INDEX exam_attempts_one_open ON exam_attempts (exam_id, student_id) WHERE status = 'IN_PROGRESS';
CREATE INDEX exam_attempts_expiry_idx ON exam_attempts (expires_at) WHERE status = 'IN_PROGRESS';

-- One row per exam question is inserted when the attempt starts (answer columns empty),
-- so unanswered questions still get marks (0) and appear in analytics.
CREATE TABLE attempt_answers (
    attempt_id          integer      NOT NULL REFERENCES exam_attempts (id) ON DELETE CASCADE,
    question_id         integer      NOT NULL REFERENCES questions (id),
    selected_option_id  integer      REFERENCES question_options (id),
    answer_text         text         CHECK (length(answer_text) <= 10000),
    flagged             boolean      NOT NULL DEFAULT false,
    saved_at            timestamptz,
    auto_marks          numeric(5,2),          -- set by AutoMarker for objective types
    marks_awarded       numeric(5,2),          -- final mark (auto copy or lecturer)
    feedback            text,
    marked_by           integer      REFERENCES users (id),
    marked_at           timestamptz,
    PRIMARY KEY (attempt_id, question_id)
);

CREATE TABLE attempt_uploads (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    attempt_id   integer     NOT NULL REFERENCES exam_attempts (id) ON DELETE CASCADE,
    question_id  integer     REFERENCES questions (id),
    file_id      integer     NOT NULL REFERENCES stored_files (id),
    uploaded_at  timestamptz NOT NULL DEFAULT now()
);

-- 330_results.sql
CREATE TABLE results (
    id                   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    attempt_id           integer      NOT NULL UNIQUE REFERENCES exam_attempts (id),
    score                numeric(7,2) NOT NULL DEFAULT 0,
    total_marks          numeric(7,2) NOT NULL,
    percentage           numeric(5,2) NOT NULL DEFAULT 0,
    objective_correct    integer      NOT NULL DEFAULT 0,
    objective_incorrect  integer      NOT NULL DEFAULT 0,
    status               varchar(8)   NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'VERIFIED', 'RELEASED')),
    overall_feedback     text,
    verified_by          integer      REFERENCES users (id),
    verified_at          timestamptz,
    released_by          integer      REFERENCES users (id),
    released_at          timestamptz,
    updated_at           timestamptz  NOT NULL DEFAULT now(),
    CHECK (status <> 'RELEASED' OR released_at IS NOT NULL)
);

-- 340_attempt_events.sql
CREATE TABLE attempt_events (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    attempt_id   integer     NOT NULL REFERENCES exam_attempts (id) ON DELETE CASCADE,
    event_type   varchar(12) NOT NULL CHECK (event_type IN ('START', 'VIEW', 'SAVE', 'CHANGE', 'FLAG', 'UNFLAG', 'FOCUS_LOST', 'FOCUS_BACK', 'SUBMIT', 'AUTO_SUBMIT')),
    question_id  integer,
    client_at    timestamptz,                    -- what the browser said (display only)
    server_at    timestamptz NOT NULL DEFAULT now(),
    metadata     jsonb       CHECK (metadata IS NULL OR octet_length(metadata::text) <= 200)
);
CREATE INDEX attempt_events_attempt_idx ON attempt_events (attempt_id, server_at);

-- 350_past_papers.sql
CREATE TABLE past_papers (
    id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id       integer      NOT NULL REFERENCES courses (id),
    title           varchar(150) NOT NULL,
    year            integer      NOT NULL CHECK (year BETWEEN 2000 AND 2100),
    term            varchar(30),
    language        varchar(2)   NOT NULL DEFAULT 'EN' CHECK (language IN ('EN', 'SI', 'BI')),
    file_id         integer      NOT NULL REFERENCES stored_files (id),
    scheme_file_id  integer      REFERENCES stored_files (id),
    scheme_visible  boolean      NOT NULL DEFAULT false,
    status          varchar(10)  NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
    uploaded_by     integer      NOT NULL REFERENCES users (id),
    uploaded_at     timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX past_papers_course_idx ON past_papers (course_id, status);

-- 390_views_for_m4.sql  (columns exactly as API_CONTRACT.md §4.3)
-- First remove M4's dev-only stand-in tables (they exist only on dev databases).
DROP TABLE IF EXISTS v_question_outcomes, v_exam_results, v_upcoming_exams;

CREATE VIEW v_question_outcomes AS
SELECT a.student_id,
       e.course_id,
       q.topic_id,
       q.id                               AS question_id,
       e.id                               AS exam_id,
       a.id                               AS attempt_id,
       r.id                               AS result_id,
       q.language,
       q.difficulty,
       q.question_type,
       eq.marks                           AS max_marks,
       COALESCE(aa.marks_awarded, 0)      AS marks_awarded,
       CASE WHEN q.question_type IN ('MCQ', 'TRUE_FALSE', 'FILL_BLANK')
            THEN COALESCE(aa.marks_awarded, 0) >= eq.marks
            ELSE COALESCE(aa.marks_awarded, 0) >= eq.marks * 0.5
       END                                AS is_correct,
       r.released_at
FROM results r
JOIN exam_attempts a    ON a.id = r.attempt_id
JOIN exams e            ON e.id = a.exam_id
JOIN attempt_answers aa ON aa.attempt_id = a.id
JOIN questions q        ON q.id = aa.question_id
JOIN exam_questions eq  ON eq.exam_id = e.id AND eq.question_id = q.id
WHERE r.status = 'RELEASED';

CREATE VIEW v_exam_results AS
SELECT a.student_id, e.course_id, e.id AS exam_id, e.title AS exam_title, e.exam_type,
       r.score, r.total_marks, r.percentage, r.released_at
FROM results r
JOIN exam_attempts a ON a.id = r.attempt_id
JOIN exams e         ON e.id = a.exam_id
WHERE r.status = 'RELEASED';

CREATE VIEW v_upcoming_exams AS
SELECT e.id AS exam_id, e.course_id, e.title, e.exam_type, e.starts_at, e.ends_at,
       COALESCE((SELECT array_agg(DISTINCT q.topic_id)
                 FROM exam_questions eq JOIN questions q ON q.id = eq.question_id
                 WHERE eq.exam_id = e.id), '{}')::integer[] AS topic_ids
FROM exams e
WHERE e.status = 'SCHEDULED' AND e.ends_at > now();
```

Notes
- Exam `phase` is never stored: `UPCOMING` when `now < starts_at`, `OPEN` when `starts_at ≤ now < ends_at`, `CLOSED` when `now ≥ ends_at`.
- Exam owner = `courses.lecturer_id` of `exams.course_id`. Admin may read everything, but never edits or marks.
- When M3's views are merged, M4 drops its dev-only tables with the same names (the lead coordinates, contract §4.3).

## 6. API (routes owned by M3)

Full request and response shapes: [`API_CONTRACT.md`](API_CONTRACT.md) §8. Summary:

| Area | Routes |
|---|---|
| Question bank | `GET/POST /courses/{courseId}/questions`, `GET/PUT/DELETE /questions/{id}`, `POST /questions/{id}/status`, `POST /courses/{courseId}/questions/bulk-status`, `GET /questions/{id}/versions`, `POST /courses/{courseId}/questions/ai-generate` 🔸ai |
| Exams | `GET/POST /courses/{courseId}/exams`, `GET/PUT/DELETE /exams/{id}`, `PUT /exams/{id}/questions`, `POST /exams/{id}/questions/suggest`, `POST /exams/{id}/schedule`, `/unschedule`, `/cancel` |
| Student exam | `GET /me/exams`, `GET /me/exams/{examId}`, `POST /exams/{examId}/attempts`, `GET /attempts/{attemptId}`, `PUT /attempts/{attemptId}/answers/{questionId}`, `POST /attempts/{attemptId}/events`, `POST /attempts/{attemptId}/uploads`, `POST /attempts/{attemptId}/submit` |
| Results (student) | `GET /me/results`, `GET /me/results/{resultId}` |
| Marking (lecturer) | `GET /exams/{examId}/attempts`, `GET /attempts/{attemptId}/marking`, `PUT /attempts/{attemptId}/marks`, `GET /uploads/{uploadId}/download`, `GET /exams/{examId}/results`, `POST /exams/{examId}/results/verify`, `POST /exams/{examId}/results/release` |
| Integrity | `GET /exams/{examId}/integrity`, `GET /attempts/{attemptId}/events` |
| Past papers | `GET/POST /courses/{courseId}/past-papers`, `GET /me/past-papers`, `PUT/DELETE /past-papers/{id}`, `GET /past-papers/{id}/download?part=paper\|scheme` |

Access rules every endpoint follows:
- Lecturer routes: `[Authorize(Roles = "lecturer")]` + `IsCourseLecturerAsync(courseId, me)`; otherwise `403`. Admin read routes add `admin`.
- Student routes: `[Authorize(Roles = "student")]` + `IsEnrolledAsync(courseId, me)` (ACTIVE) and, for an attempt or result id, `student_id = me` in the SQL `WHERE`. Someone else's id returns `404`, never `403` (do not reveal that it exists).

## 7. Pages and dashboard cards

| Route | Role | Page |
|---|---|---|
| `/student/exams` | student | tabs Upcoming / Open / Past, countdowns, exam details with "Start" |
| `/student/exams/:examId/take` (new) | student | full-screen exam |
| `/student/results`, `/student/results/:resultId` (new) | student | list; score ring, per-question review |
| `/student/past-papers` | student | filter by course and year, open PDF |
| `/lecturer/questions`, `/lecturer/questions/ai` | lecturer | bank; AI drafts |
| `/lecturer/exams`, `/lecturer/exams/:examId` (new) | lecturer | list; builder + Results + Integrity tabs |
| `/lecturer/marking`, `/lecturer/marking/:attemptId` (new) | lecturer | attempts to mark; marking view |

Dashboard cards to make real (contract §12): "Upcoming exams" and exam items in "Today" (student); hero "marked %" and "Today" items (lecturer). Move each card from `modules/dashboard/live.tsx` into `modules/assessment/widgets.tsx` with the same `id`.

## 8. Build steps (follow in this order, one PR per step)

### Step 1: Question bank CRUD
- [ ] Migration `300_question_bank.sql`.
- [ ] `QuestionValidator` (contract §8.1): MCQ 2–6 options, exactly one correct; TRUE_FALSE needs `correctAnswer`; FILL_BLANK 1–5 accepted answers; marks 0.5–100; text ≤ 4000; topic must belong to the course (`400 validation`).
- [ ] `QuestionsController`: list with filters + paging (newest first), get, create (DRAFT, MANUAL), edit (old content into `question_versions`, `version + 1`; `409 in_use` if the question is in a SCHEDULED exam), status change (reason required for REJECTED), bulk status (≤ 100 ids), delete (only DRAFT/REJECTED never used in an exam, else `409 in_use`), versions.
- [ ] Activity log entries: question created / approved / rejected / archived (`IActivityLogger.LogAsync`, add the new type names to `ActivityTypes`).
- [ ] Frontend `/lecturer/questions`: course picker, filter bar (topic, type, difficulty, status, language, search), table with status chips, bulk approve/archive, editor drawer (type-specific fields, live preview), version history.

### Step 2: AI question drafts (after the lead's `IAiService`; use `MockAiProvider` until then)
- [ ] `POST /courses/{courseId}/questions/ai-generate`. The prompt includes course title, topic name, type, difficulty, count (1–10), language and optional focus; optionally topic text from M2's `MaterialSearch` as `ReferenceText`. `JsonOutput = true`; validate every item with `QuestionValidator`; save valid ones as DRAFT, `source = AI`; return `{ questions, rejected }`. Malformed JSON → nothing saved, `503 ai_unavailable` with a clear message (contract §1.5); daily quota → `429 ai_limit_reached`.
- [ ] No personal data in the prompt (no student names or numbers).
- [ ] Frontend `/lecturer/questions/ai`: form → generated cards with "Approve", "Edit", "Reject" each, "Approve all valid". Violet AI accent; label "AI draft. Review before use".

### Step 3: Exam builder and scheduling
- [ ] Migration `310_exams.sql`.
- [ ] Exam CRUD (edits only in DRAFT, `409 invalid_state`), set questions (APPROVED, same course; marks default to the question's marks), `suggest` (random APPROVED by difficulty distribution, report `shortBy`, nothing saved), schedule (≥ 1 question, `startsAt` in the future, `endsAt > startsAt`, window ≥ duration), unschedule (only before `startsAt`), cancel (reason), delete (DRAFT only).
- [ ] After schedule and cancel commit: `NotifyCourseStudentsAsync(courseId, EXAM, …, email: true)`.
- [ ] Frontend `/lecturer/exams` (list by status) and `/lecturer/exams/:examId` with steps **Details → Questions → Schedule → Review**. Questions step: left = bank with filters, right = exam paper (order, marks, total), "Auto-pick by difficulty" dialog (30/50/20 sliders).

### Step 4: Online exam (student)
- [ ] Migrations `320_attempts.sql` and `340_attempt_events.sql`.
- [ ] `GET /me/exams`, `GET /me/exams/{examId}` (SCHEDULED/CANCELLED exams of ACTIVE courses only; no questions).
- [ ] Start/resume in **one transaction**: ACTIVE enrolment, phase OPEN, attempts left, no IN_PROGRESS attempt (else return it with `200`); `expires_at = min(now + duration, ends_at)`; save shuffled `question_order` / `option_order`; insert one `attempt_answers` row per exam question; insert `START` event. The partial unique index stops double starts from two tabs.
- [ ] Autosave `PUT /attempts/{id}/answers/{questionId}`: only IN_PROGRESS and `now ≤ expires_at + SubmitGraceSeconds`, else `409 attempt_closed`. The server writes `SAVE` (first answer) or `CHANGE` (answer replaced) and `FLAG`/`UNFLAG` events itself.
- [ ] `POST /attempts/{id}/events` accepts only client-side types `VIEW`, `FOCUS_LOST`, `FOCUS_BACK` (others are ignored), ≤ 50 per call.
- [ ] Submit: lock the row (`SELECT … FOR UPDATE`), run `AutoMarker`, set SUBMITTED, create the DRAFT result, write `SUBMIT`; after commit `RecordActivityAsync(student, EXAM_SUBMITTED, "EXAM_ATTEMPT", attemptId, courseId)`.
- [ ] `AttemptExpiryService` every 60 s: IN_PROGRESS with `expires_at < now() - SubmitGraceSeconds` → same as submit but `AUTO_SUBMITTED` and `AUTO_SUBMIT` event. `GET /attempts/{id}` does the same lazily.
- [ ] Uploads (only when `allow_handwritten_upload`; until `expires_at + UploadGraceMinutes`): `IFileStorage` category `SUBMISSION`, images/PDF only, limits from contract §1.6.
- [ ] Never put `isCorrect`, `correctAnswer`, `acceptedAnswers`, `modelAnswer` in a student response (a unit test serialises `Attempt` and checks).
- [ ] Frontend `/student/exams`: tabs with countdowns; details page with instructions + "Start" confirm. `/student/exams/:examId/take`: full screen; timer from `expiresAt - serverNow` (red under 5 min); Previous/Next; navigator grid (Answered / Not answered / Flagged); autosave on change (debounce 1 s, retry queue when offline, "Saved" indicator); submit dialog listing unanswered questions; "Exam submitted" screen. Send `VIEW` and `FOCUS_LOST`/`FOCUS_BACK` (`visibilitychange`, `blur`) in batches every 10 s.

### Step 5: Marking and results
- [ ] Migration `330_results.sql` (needed by step 4's submit: merge 330 together with step 4 if you prefer).
- [ ] `AutoMarker` (pure): MCQ by option id; TRUE_FALSE exact; FILL_BLANK trimmed, case-insensitive, inner spaces collapsed, any accepted answer; empty answer = 0. Full marks or 0 (no partial).
- [ ] Lecturer: attempts list (pending manual marks first), marking view (model answer, correct answer, uploads), save marks (0..max, feedback ≤ 2000; recalculates score, total, percentage; `409 invalid_state` after RELEASED), results with stats, verify (only results with no pending manual marks), release.
- [ ] Release in one transaction; after commit: notify each student (`RESULT`, email, link `/student/results/{id}`), then call every `IResultsReleasedHandler` with `ResultsReleased(examId, courseId, studentIds, resultIds)`.
- [ ] Student: `/me/results` and `/me/results/{id}` (RELEASED only, else `404`).
- [ ] Frontend `/lecturer/marking` → attempts table → `/lecturer/marking/:attemptId` (answer, model answer, uploaded files side by side; marks input; feedback; "Save & next"). Results tab with stats + Verify/Release (confirm dialogs).
- [ ] Frontend `/student/results` + `/student/results/:resultId`: score ring, objective correct/incorrect, per-question review with explanation and feedback, topic tags, link "See what to study next" → `/student/progress`.

### Step 6: Views for M4
- [ ] `390_views_for_m4.sql` exactly as §5. Tell the M4 owner and the lead when merged (M4 drops its dev tables in the same release).

### Step 7: Exam integrity analytics
- [ ] `IntegrityRules` (pure): `REVIEW_RECOMMENDED` when focus losses ≥ 5, or answer changes ≥ 3 × questions, or ≥ 30% of answers saved under 5 s after the question's `VIEW`. `longPauses` = gaps > 10 min between events (shown, not used in the rule). Thresholds from `Assessment:Integrity`.
- [ ] `GET /exams/{examId}/integrity`, `GET /attempts/{attemptId}/events` (uses `server_at`).
- [ ] Frontend "Integrity" tab: table (student, focus losses, answer changes, fast answers, chip "Normal" / "Review recommended"); click → event timeline. Text: "Unusual activity for review. This is not proof of cheating."

### Step 8: Past papers
- [ ] Migration `350_past_papers.sql`; endpoints in contract §8.6 with `IFileStorage` (`PAST_PAPER`, PDF only). Students see PUBLISHED only; the scheme only when `scheme_visible`.
- [ ] Frontend `/student/past-papers` (filter by course and year, open PDF); lecturer upload/manage in a "Past papers" tab of the course page.

### Step 9: Testing (record in `docs/testing/m3-results.md`)
- [ ] Unit tests in `backend/LearnX.Tests/Assessment/`: `AutoMarker` (each type, empty answer, extra spaces/case), `IntegrityRules`, `ExamPhase`, `QuestionValidator`, student JSON has no answer fields.
- [ ] Functional: the demo script in §10 end to end.

### Step 10: UML + Figma (guide sections 14–21)
- [ ] Use case; class diagram; sequences: online examination, AI question generation, handwritten submission; activity: exam lifecycle. Save in `docs/uml/m3/`.

## 9. Security checklist (test each one, record the result)

| # | Test | Expected |
|---|---|---|
| 1 | Student B opens student A's attempt or result id | `404` |
| 2 | Start before `startsAt`, after `endsAt`, or twice when `allowedAttempts = 1` | `409 invalid_state` |
| 3 | Change the computer clock | expiry unchanged; save after expiry + grace → `409 attempt_closed` |
| 4 | Student sends `marksAwarded` or `status` in any body | ignored (not in the request record) |
| 5 | Network tab during an exam | no `isCorrect`, `correctAnswer`, `acceptedAnswers`, `modelAnswer` |
| 6 | Lecturer A opens lecturer B's question/exam/attempt | `403` |
| 7 | Student not enrolled (or PENDING_PAYMENT) opens `/me/exams/{id}` | `404` |
| 8 | Upload `.exe` renamed `.png`; a file over the limit | `415`; `413` |
| 9 | Download another student's upload | `404` |
| 10 | AI returns malformed JSON | nothing saved, clear message |
| 11 | Two tabs press "Start" at the same time | one attempt only |
| 12 | Result not yet RELEASED, student opens it | `404` |

## 10. Demo script

Lecturer generates 5 AI MCQs on Electricity → approves 4, edits 1 → builds "Science Quiz 1" (auto-pick 30/50/20) + 1 essay → schedules it (students notified) → student takes it (timer, navigator, flag, autosave, switches tab once) → submits → MCQs marked at once → lecturer marks the essay, verifies, releases → student sees result + feedback → Integrity tab shows "Normal" / "Review recommended" → M4 shows Electricity as weak.

## 11. Instructions for your AI agent

> Module: M3 Assessment & examination. Read `docs/plan/README.md`, `docs/plan/ARCHITECTURE.md`, `docs/plan/API_CONTRACT.md` (§1–5, §8, §11–13) and `docs/plan/M3-assessment.md`.
> Work through the build steps in order, one step per PR. Use the exact routes, types, status values and SQL from these files. Every endpoint: role + course ownership/enrolment check; student identity only from `User.GetUserId()`; other students' ids return 404. Correct answers never appear in a student response before release; the backend owns all timing; students never send marks; AI output is always a DRAFT. Files only through `IFileStorage`, notifications through `INotificationService`, XP through `IEngagementService`. New SQL only in `Sql/3xx_*.sql`; never edit another module's table. Put marking and integrity rules in pure classes with unit tests. Run `dotnet build -warnaserror`, `npm run lint`, `npm run build` (and `dotnet test` once the test project exists) after each step, then stop and show me the diff.
