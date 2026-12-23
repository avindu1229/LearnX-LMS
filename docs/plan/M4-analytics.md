# M4: Adaptive academic intelligence

> **Note:** this is the plan from before the code was written, so some file names here are different now. For today's files, see [CODE_MAP.md](../CODE_MAP.md).

> **"UNDERSTAND ME."** Turns released M3 results into learning insight: performance history, question- and topic-level analysis, weak/strong topics, progress, personalised recommendations with M2 resources in the student's language, study plan, "What should I study now?", exam readiness indicator, AI academic assistant, lecturer class analytics and topic heatmap.

**Owner:** M4 member · **Backend:** `backend/LearnX.Api/Modules/Analytics/` · **Frontend:** `frontend/src/modules/analytics/` · **Migrations:** `400–499` (+ dev data in `Sql/dev/`)
**Read first:** [`README.md`](README.md), [`ARCHITECTURE.md`](ARCHITECTURE.md), [`API_CONTRACT.md`](API_CONTRACT.md) §1–5, §9, §11–13, and the M4 guide PDF.

---

## 1. Main responsibilities

| Area | M4 is responsible for |
|---|---|
| Analysis | Question-level and topic-level results per student and per class, from released results only |
| Topic status | WEAK / NEEDS_IMPROVEMENT / GOOD / STRONG with admin-configurable thresholds |
| Progress | Overall percentage, trend, change, history per topic and per course |
| Recommendations | Rule-based, idempotent, with a plain-words reason and resources from M2 in the student's language |
| "What should I study now?" | One best next topic with steps (signature feature) |
| Study plan | Day-by-day plan built by rules; AI may only re-word the text |
| Exam readiness | Transparent formula, "preparedness indicator, not a prediction" |
| AI assistant | Explains the student's own numbers in simple words (no personal data sent) |
| Lecturer analytics | Class KPIs, distribution, strongest/weakest topics, question analysis, students × topics heatmap, single-student insight |

**M3 answers "What did the student score?" M4 answers "What does the result tell us, and what should the student learn next?"** (say this in the viva).

**M4 does not own:** official marks, verification, release (M3; M4 never writes M3 tables), learning content (M2; ask `ILearningResources`), delivering notifications and XP (M5; call the services).

Topic percentages are **learning indicators, not official marks**. Readiness is a **preparedness indicator, not a pass/fail prediction**. Show both sentences in the UI.

## 2. How M4 fits with the other modules

| Direction | What |
|---|---|
| M3 → M4 | Views `v_question_outcomes`, `v_exam_results`, `v_upcoming_exams` (read only); `IResultsReleasedHandler` call after each release |
| M2 → M4 | View `v_practice_outcomes`; `ILearningResources.ForTopicAsync`; tables `courses`, `course_topics`, `enrollments`; `CourseAccess` |
| M1 → M4 | `student_profiles.preferred_language` (after M1 step 2; default `EN`), `users.full_name`, `student_profiles.student_number` for lecturer views |
| Lead → M4 | `IAiService` (`AiFeature.StudyPlan`, `AiFeature.Assistant`), `Common/Events` |
| M4 → M5 | `INotificationService` (`RECOMMENDATION`, HIGH only, max 1 per student per day); `IEngagementService.RecordActivityAsync` (`STUDY_PLAN_ITEM_DONE`, `RECOMMENDATION_DONE`) |

## 3. Current status (checked on `dev`)

Nothing built yet. All M4 pages exist as "Coming soon" (`frontend/src/modules/analytics/index.tsx`); `Modules/Analytics/` has only a README. Dashboard cards "Weak topics / next action" and "Class activity / topic heatmap" show sample data.

**Before M3 is ready:** create `backend/LearnX.Api/Sql/dev/400_m4_sample_outcomes.sql`. It creates **tables** with exactly the names and columns of the three M3 views and fills them with realistic data for the demo student in SCI-101 (3 released exams, every SCI-101 topic, mixed results: one topic weak about 40%, one strong about 90%) and one upcoming exam in 3 days. Guard it so it does nothing once the real views exist:

```sql
DO $$
BEGIN
  IF to_regclass('v_question_outcomes') IS NULL THEN
    CREATE TABLE v_question_outcomes (student_id integer, course_id integer, topic_id integer, question_id integer,
      exam_id integer, attempt_id integer, result_id integer, language varchar(2), difficulty varchar(6),
      question_type varchar(12), max_marks numeric(5,2), marks_awarded numeric(5,2), is_correct boolean, released_at timestamptz);
    CREATE TABLE v_exam_results (student_id integer, course_id integer, exam_id integer, exam_title varchar(150),
      exam_type varchar(7), score numeric(7,2), total_marks numeric(7,2), percentage numeric(5,2), released_at timestamptz);
    CREATE TABLE v_upcoming_exams (exam_id integer, course_id integer, title varchar(150), exam_type varchar(7),
      starts_at timestamptz, ends_at timestamptz, topic_ids integer[]);
    -- INSERT rows here: look up ids with sub-selects, e.g.
    -- (SELECT id FROM users WHERE email = 'student@learnx.local'), (SELECT id FROM courses WHERE course_code = 'SCI-101')
  END IF;
END $$;
```
M3's `390_views_for_m4.sql` drops these tables before it creates the views, so nothing else is needed when M3 merges. Use sub-selects (never hard-coded ids) for users, courses and topics.

## 4. Architecture

### Backend (`Modules/Analytics/`)
| File | Responsibility |
|---|---|
| `StudentAnalyticsController.cs` | `/api/me/performance`, `/api/me/topics…`, `/api/me/recommendations…`, `/api/me/next-action` |
| `StudyPlanController.cs` | `/api/me/study-plan…` |
| `ReadinessController.cs` | `/api/me/exam-readiness/{examId}` |
| `AssistantController.cs` | `/api/me/assistant` |
| `LecturerAnalyticsController.cs` | `/api/lecturer/courses/{courseId}/…`, `/api/lecturer/students/{studentId}/insight` |
| `AnalyticsAdminController.cs` | `/api/admin/analytics/settings`, `/api/admin/analytics/recalculate` |
| `AnalyticsModels.cs` | request/response records (contract §9.1) |
| `AnalyticsStore.cs` | SQL over the views and M4 tables |
| `AnalyticsEngine.cs` | recalculates snapshots for a student (and course) |
| `AnalyticsResultsHandler.cs` | `IResultsReleasedHandler` → engine + recommendations; catches its own errors |
| `Rules/TopicStatusRules.cs`, `TrendRules.cs`, `PriorityRules.cs`, `RecommendationRules.cs`, `NextActionRules.cs`, `ReadinessCalculator.cs`, `StudyPlanBuilder.cs` | pure rules, unit-tested, no database |
| `AnalyticsSettingsReader.cs` | reads `analytics_settings` (cached 1 minute, cleared on PUT) |
| `AiWording.cs` | builds the anonymous fact JSON and validates AI output |

### Frontend (`modules/analytics/`)
| File | Responsibility |
|---|---|
| `index.tsx` | routes, sidebar links ("Understand me" / "Insights"), widgets |
| `api.ts`, `types.ts` | calls and types exactly as contract §9 |
| `pages/ProgressPage.tsx`, `TopicDetailPage.tsx` | `/student/progress`, `/student/progress/topics/:topicId` |
| `pages/StudyPlanPage.tsx`, `ReadinessPage.tsx`, `AssistantPage.tsx` | student pages |
| `pages/InsightsPage.tsx`, `HeatmapPage.tsx`, `StudentInsightsPage.tsx` | lecturer pages |
| `pages/AnalyticsSettingsPage.tsx` | `/admin/analytics` (optional) |
| `components/NextActionCard.tsx`, `TopicCard.tsx`, `StatusChip.tsx` (text + colour), `ReadinessGauge.tsx`, charts (Recharts, `docs/DESIGN.md`) | shared pieces |
| `widgets.tsx` | "Weak topics / next action" (student), "Class activity / topic heatmap" (lecturer), study-plan items for "Today" |

## 5. Database

Write these files exactly like this:

```sql
-- 400_analytics_settings.sql  (single row, editable by admin)
CREATE TABLE analytics_settings (
    id                     smallint     PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    weak_max               integer      NOT NULL DEFAULT 49,
    needs_improvement_max  integer      NOT NULL DEFAULT 69,
    good_max               integer      NOT NULL DEFAULT 84,
    w_topic                numeric(3,2) NOT NULL DEFAULT 0.50,
    w_recent               numeric(3,2) NOT NULL DEFAULT 0.30,
    w_practice             numeric(3,2) NOT NULL DEFAULT 0.20,
    weak_penalty           numeric(4,1) NOT NULL DEFAULT 5,
    updated_by             integer      REFERENCES users (id),
    updated_at             timestamptz  NOT NULL DEFAULT now(),
    CHECK (weak_max < needs_improvement_max AND needs_improvement_max < good_max AND good_max <= 100),
    CHECK (w_topic + w_recent + w_practice = 1)
);
INSERT INTO analytics_settings DEFAULT VALUES;

-- 410_performance.sql  (snapshots; can always be rebuilt from the views)
CREATE TABLE topic_performance (
    student_id           integer      NOT NULL REFERENCES users (id),
    topic_id             integer      NOT NULL REFERENCES course_topics (id) ON DELETE CASCADE,
    course_id            integer      NOT NULL REFERENCES courses (id),
    questions_attempted  integer      NOT NULL,
    questions_correct    integer      NOT NULL,
    percentage           numeric(5,2) NOT NULL,
    status               varchar(17)  NOT NULL CHECK (status IN ('WEAK', 'NEEDS_IMPROVEMENT', 'GOOD', 'STRONG')),
    previous_percentage  numeric(5,2),
    last_assessed_at     timestamptz,
    calculated_at        timestamptz  NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, topic_id)
);
CREATE INDEX topic_performance_course_idx ON topic_performance (course_id, topic_id);

CREATE TABLE student_performance (
    student_id          integer      NOT NULL REFERENCES users (id),
    course_id           integer      NOT NULL REFERENCES courses (id),
    overall_percentage  numeric(5,2),
    assessment_count    integer      NOT NULL DEFAULT 0,
    trend               varchar(15)  NOT NULL CHECK (trend IN ('IMPROVING', 'STABLE', 'DECLINING', 'NOT_ENOUGH_DATA')),
    change              numeric(6,2),
    calculated_at       timestamptz  NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, course_id)
);

CREATE TABLE topic_performance_history (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id   integer      NOT NULL REFERENCES users (id),
    topic_id     integer      NOT NULL REFERENCES course_topics (id) ON DELETE CASCADE,
    percentage   numeric(5,2) NOT NULL,
    recorded_at  timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX topic_history_idx ON topic_performance_history (student_id, topic_id, recorded_at);

-- 420_recommendations.sql
CREATE TABLE recommendations (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id   integer      NOT NULL REFERENCES users (id),
    course_id    integer      NOT NULL REFERENCES courses (id),
    topic_id     integer      NOT NULL REFERENCES course_topics (id) ON DELETE CASCADE,
    rec_type     varchar(17)  NOT NULL CHECK (rec_type IN ('REVISE', 'PRACTICE_EASY', 'PRACTICE_MEDIUM', 'PRACTICE_ADVANCED', 'ASK_TUTOR', 'FLASHCARDS', 'MOCK_EXAM')),
    priority     varchar(6)   NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    reason       varchar(300) NOT NULL,
    status       varchar(9)   NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'DONE', 'DISMISSED')),
    notified_at  timestamptz,                 -- set when a RECOMMENDATION notification was sent
    created_at   timestamptz  NOT NULL DEFAULT now(),
    done_at      timestamptz
);
CREATE UNIQUE INDEX recommendations_one_open ON recommendations (student_id, topic_id, rec_type) WHERE status = 'NEW';

-- 430_study_plans.sql
CREATE TABLE study_plans (
    id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id       integer     NOT NULL REFERENCES users (id),
    course_id        integer     REFERENCES courses (id),
    exam_id          integer,                 -- M3 exam id (no FK: M4 does not depend on M3 tables)
    start_date       date        NOT NULL,
    end_date         date        NOT NULL CHECK (end_date >= start_date),
    minutes_per_day  integer     NOT NULL CHECK (minutes_per_day BETWEEN 15 AND 240),
    status           varchar(9)  NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'COMPLETED', 'ARCHIVED')),
    summary          text        NOT NULL,
    ai_worded        boolean     NOT NULL DEFAULT false,
    created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX study_plans_one_active ON study_plans (student_id) WHERE status = 'ACTIVE';

CREATE TABLE study_plan_items (
    id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plan_id           integer      NOT NULL REFERENCES study_plans (id) ON DELETE CASCADE,
    item_date         date         NOT NULL,
    topic_id          integer      REFERENCES course_topics (id) ON DELETE SET NULL,
    activity          varchar(200) NOT NULL,
    activity_type     varchar(10)  NOT NULL CHECK (activity_type IN ('REVISE', 'PRACTICE', 'FLASHCARDS', 'PAST_PAPER', 'MOCK_EXAM', 'REST')),
    duration_minutes  integer      NOT NULL CHECK (duration_minutes BETWEEN 0 AND 240),
    priority          varchar(6)   NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    status            varchar(7)   NOT NULL DEFAULT 'TODO' CHECK (status IN ('TODO', 'DONE', 'SKIPPED')),
    link              varchar(300),
    done_at           timestamptz
);
CREATE INDEX study_plan_items_plan_idx ON study_plan_items (plan_id, item_date);

-- 440_exam_readiness.sql
CREATE TABLE exam_readiness (
    student_id     integer      NOT NULL REFERENCES users (id),
    exam_id        integer      NOT NULL,     -- M3 exam id (no FK, see above)
    readiness      numeric(5,2) NOT NULL CHECK (readiness BETWEEN 0 AND 100),
    level          varchar(12)  NOT NULL CHECK (level IN ('NOT_READY', 'ALMOST_READY', 'READY')),
    components     jsonb        NOT NULL,     -- { topicPerformance, recentPerformance, practicePerformance, weakTopicPenalty }
    calculated_at  timestamptz  NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, exam_id)
);
```

## 6. API (routes owned by M4)

Full shapes: [`API_CONTRACT.md`](API_CONTRACT.md) §9.

| Area | Routes |
|---|---|
| Student | `GET /me/performance`, `GET /me/topics`, `GET /me/topics/{topicId}`, `GET /me/recommendations`, `POST /me/recommendations/{id}/status`, `GET /me/next-action`, `GET/POST /me/study-plan`, `PUT /me/study-plan/items/{itemId}`, `GET /me/exam-readiness/{examId}`, `POST /me/assistant` 🔸ai |
| Lecturer / admin | `GET /lecturer/courses/{courseId}/analytics`, `/topics`, `/heatmap`, `/questions`, `/students`, `/progress`; `GET /lecturer/students/{studentId}/insight?courseId` |
| Admin | `GET/PUT /admin/analytics/settings`, `POST /admin/analytics/recalculate` |

Access rules: student routes use only `User.GetUserId()` (no student id in any student route) and check ACTIVE enrolment for course/topic/exam ids (`404` otherwise). Lecturer routes check `IsCourseLecturerAsync` (`403`); single-student insight also checks `IsStudentInLecturerCourseAsync` (`404`). Admin may read every lecturer route.

## 7. Pages and dashboard cards

| Route | Role | Page |
|---|---|---|
| `/student/progress`, `/student/progress/topics/:topicId` (new) | student | overall card, results line, topic grid, next action; topic detail |
| `/student/study-plan` | student | generator + day-by-day timeline |
| `/student/readiness` | student | gauge, components, advice |
| `/student/assistant` | student | AI Q&A on own numbers |
| `/lecturer/insights`, `/lecturer/heatmap`, `/lecturer/student-insights` | lecturer | class analytics, heatmap, student profile |
| `/admin/analytics` (optional, new) | admin | thresholds and weights |

Dashboard cards to make real (contract §12): "Weak topics / next action" and study-plan items in "Today" (student); "Class activity / topic heatmap" (lecturer); the KPI "average" (student). Move each from `modules/dashboard/live.tsx` into `modules/analytics/widgets.tsx` with the same `id`.

## 8. Rules (put each in a pure class with unit tests)

| Rule | Definition |
|---|---|
| Topic percentage | `questions_correct / questions_attempted × 100` over `v_question_outcomes` (all released attempts) for that student and topic |
| Topic status | `≤ weak_max` WEAK, `≤ needs_improvement_max` NEEDS_IMPROVEMENT, `≤ good_max` GOOD, else STRONG (defaults 49 / 69 / 84) |
| Course overall | average of `v_exam_results.percentage` for that course |
| Trend | fewer than 2 results → NOT_ENOUGH_DATA; else last minus first of the last 3 results: ≥ +5 pp IMPROVING, ≤ −5 pp DECLINING, else STABLE; `change` = that difference |
| Priority (contract §9.2) | HIGH if WEAK and an exam on that topic within 7 days, or WEAK with a mistake in the latest released result; MEDIUM if WEAK or NEEDS_IMPROVEMENT; LOW otherwise |
| Recommendation types | WEAK → REVISE, PRACTICE_EASY, FLASHCARDS (+ ASK_TUTOR if a mistake in the latest result); NEEDS_IMPROVEMENT → REVISE, PRACTICE_MEDIUM; GOOD → PRACTICE_ADVANCED; STRONG → none; HIGH with an exam within 7 days → also MOCK_EXAM |
| Next action | score = (100 − percentage) + 30 if exam on topic ≤ 3 days (+15 if ≤ 7) + 10 if a mistake in the latest result − 10 if practised in the last 2 days; highest wins; steps READ → ASK_TUTOR → PRACTICE → FLASHCARDS |
| Readiness (contract §9.2) | `w_topic × weighted topic % (exam topics, weighted by attempted questions) + w_recent × average of last 3 results in the course + w_practice × practice accuracy last 14 days − weak_penalty × WEAK exam topics`, clamped 0–100; `< 50` NOT_READY, `50–74` ALMOST_READY, `≥ 75` READY. A topic with no data counts as 0 and gets the advice "Not assessed yet" |
| Question analysis | `correctRate` over ≥ 5 attempts: < 30% TOO_HARD, > 95% TOO_EASY |
| Distribution bands | `0-49`, `50-69`, `70-84`, `85-100` of each student's course overall |

## 9. Build steps (guide section 26 order, one PR per step)

### Step 1: Settings, rules and sample data
- [ ] Migration `400_analytics_settings.sql`; `AnalyticsSettingsReader`; `GET/PUT /admin/analytics/settings` (validate `weakMax < needsImprovementMax < goodMax ≤ 100`, weights sum to 1).
- [ ] `Sql/dev/400_m4_sample_outcomes.sql` as in §3.
- [ ] `TopicStatusRules.Classify` + unit tests (0, 49, 50, 69, 70, 84, 85, 100).

### Step 2: Question- and topic-level analysis
- [ ] Migration `410_performance.sql`.
- [ ] `AnalyticsEngine.RecalculateStudentAsync(studentId, courseId?)`: outcomes → per topic attempted/correct/percentage/status (keep `previous_percentage`, append history only when the value changed) → per course overall/trend/change. One transaction per student.
- [ ] `AnalyticsResultsHandler : IResultsReleasedHandler` → recalc each student, then step 4. Catch and log its own errors.
- [ ] `POST /admin/analytics/recalculate` (admin) rebuilds everything (useful after seeding).
- [ ] `GET /me/performance`, `GET /me/topics`, `GET /me/topics/{topicId}`.

### Step 3: Progress pages
- [ ] History from `topic_performance_history` and `v_exam_results`; "practice" box from `v_practice_outcomes` (last 14 days).
- [ ] Frontend `/student/progress`: overall card (percentage, trend arrow, change), results line chart, topic cards coloured by status **with a text label**, course filter; `/student/progress/topics/:topicId`: difficulty and type bars, history line, recent mistakes, resources.

### Step 4: Recommendations
- [ ] Migration `420_recommendations.sql`. `RecommendationRules` + `PriorityRules` (§8). Reason in plain words: "Electricity is 42% and your Science exam is in 3 days."
- [ ] Insert with `ON CONFLICT DO NOTHING` (unique open index), so running twice creates nothing new. Old NEW items whose topic became GOOD/STRONG are set DISMISSED.
- [ ] Notify `RECOMMENDATION` only for new HIGH items and only if the student has no recommendation with `notified_at` today; set `notified_at`.
- [ ] `GET /me/recommendations`, `POST /me/recommendations/{id}/status` (DONE → `RecordActivityAsync(student, RECOMMENDATION_DONE, "RECOMMENDATION", id, courseId)`).

### Step 5: Resources in the student's language
- [ ] `ILearningResources.ForTopicAsync(topicId, preferredLanguage)` (M2). Until M2 has resources, return links `/ask-my-course?topicId=` and `/practice?topicId=` so a card is never empty.

### Step 6: "What should I study now?" (signature feature)
- [ ] `GET /me/next-action` with `NextActionRules` (§8). `{ action: null }` when no data.
- [ ] Frontend: big card on `/student/progress` and the dashboard widget: topic, percentage ring, priority chip, reasons, step buttons.

### Step 7: Study plan
- [ ] Migration `430_study_plans.sql`. `StudyPlanBuilder`: HIGH topics first, alternate REVISE/PRACTICE, one REST or mixed-review day per 7, last day MOCK_EXAM when an exam is chosen, fit `minutesPerDay`. Previous ACTIVE plan → ARCHIVED in the same transaction.
- [ ] `useAi: true` → AI re-words `summary` and `activity` only; check same item count, dates and topic ids, else keep the rule text (`aiWorded = false`).
- [ ] `GET /me/study-plan`, `PUT /me/study-plan/items/{itemId}` (DONE → `RecordActivityAsync(student, STUDY_PLAN_ITEM_DONE, "STUDY_PLAN_ITEM", itemId, plan.courseId)`; when every item is DONE/SKIPPED, plan → COMPLETED).
- [ ] Frontend `/student/study-plan`: form (course, exam, days, minutes/day, "Use AI wording") → timeline with check boxes, progress bar, "Regenerate".

### Step 8: Exam readiness
- [ ] Migration `440_exam_readiness.sql`. `ReadinessCalculator` (§8); `GET /me/exam-readiness/{examId}` (exam must be in `v_upcoming_exams` and the student ACTIVE in its course) saves the snapshot.
- [ ] Frontend `/student/readiness`: pick an exam → gauge with level label, components bars, exam topics with status, advice, the "not a prediction" note.

### Step 9: AI academic assistant
- [ ] `POST /me/assistant`: a small JSON of facts (topic names, percentages, statuses, last 3 results, upcoming exam dates, plan progress). **No names, emails, student numbers or ids.** Prompt: simple words, student's preferred language, max 150 words, only these facts. Return `basedOn` = fact labels used.
- [ ] Frontend `/student/assistant`: chat-style Q&A with suggested questions, violet AI accent.

### Step 10: Lecturer analytics
- [ ] Endpoints in contract §9.3 with the access rules in §6.
- [ ] Frontend `/lecturer/insights` (course picker, KPI row, trend line, distribution bars, strongest/weakest topics, question table with flags), `/lecturer/heatmap` (students × topics, single-hue sequential scale, value in tooltip, status text, table toggle), `/lecturer/student-insights` (search → profile).

### Step 11: Testing (record in `docs/testing/m4-results.md`)
- [ ] Unit tests in `backend/LearnX.Tests/Analytics/` for every rule in §8.
- [ ] Functional table from the guide: 8/10 → 80% GOOD; 4/10 → 40% WEAK; weak topic → recommendation; Sinhala student → Sinhala resources first; 42% → 68% = +26 pp; weak + exam in 3 days → HIGH.

### Step 12: UML
- [ ] Use case, class diagram, sequences "What should I study now?" and "AI study plan", component and deployment views. Save in `docs/uml/m4/`.

## 10. Security checklist

| # | Test | Expected |
|---|---|---|
| 1 | Student calls any `/me/...` | only own data; no student route accepts a student id |
| 2 | Lecturer A requests course B analytics | `403` |
| 3 | Lecturer asks for a student not in their course | `404` |
| 4 | Not signed in | `401` |
| 5 | Request body contains `percentage` or `status` for a topic | ignored |
| 6 | AI returns a malformed plan or text | rule text kept, nothing invalid saved |
| 7 | Assistant request in the network log | no names, emails, numbers or ids sent to the AI |
| 8 | M3 result that is DRAFT or VERIFIED (not yet released) | not visible in any M4 number (views use RELEASED only) |

## 11. Demo script

Student opens Progress: 75% overall, improving +13 pp; Electricity 40% WEAK, Photosynthesis 90% STRONG → "What should I study now?" says Electricity, HIGH, exam in 3 days → opens a Sinhala Electricity note (M2) → generates a 7-day plan with AI wording → readiness 58% "Almost ready" → asks the assistant "Why am I weak in Electricity?" → lecturer opens the heatmap and question analysis.

## 12. Instructions for your AI agent

> Module: M4 Adaptive academic intelligence. Read `docs/plan/README.md`, `docs/plan/ARCHITECTURE.md`, `docs/plan/API_CONTRACT.md` (§1–5, §9, §11–13) and `docs/plan/M4-analytics.md`.
> Work through the build steps in order, one step per PR. M4 only **reads** M3/M2 data through the agreed views and services; it never writes marks or other modules' tables. Use the exact routes, types and SQL from these files. Student endpoints use only `User.GetUserId()`; lecturer endpoints check course ownership. Put every rule in §8 in a pure class with unit tests, thresholds from `analytics_settings`. AI gets only anonymous numbers, topic names and dates through `IAiService`; validate its output. Charts follow `docs/DESIGN.md` (validated palette, text labels, not colour only). New SQL only in `Sql/4xx_*.sql`, dev data only in `Sql/dev/`. Run `dotnet build -warnaserror`, `dotnet test`, `npm run lint`, `npm run build` after each step, then stop and show me the diff.
