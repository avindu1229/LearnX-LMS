# M4: Adaptive academic intelligence

> "UNDERSTAND ME" — turns released M3 results into learning insight: performance history, question- and topic-level analysis, weak/strong topics, progress, personalised recommendations with M2 resources in the student's language, study plan, "What should I study now?", exam readiness indicator, AI academic assistant, lecturer class analytics and topic heatmap.

**Owner:** M4 member · **Code:** `backend/LearnX.Api/Modules/Analytics/`, `frontend/src/modules/analytics/` · **Migrations:** `400–499`
**Read first:** `docs/plan/README.md`, `docs/plan/API_CONTRACT.md` (sections 1–5, 9, 11–13).

## 1. Status

Nothing built yet. All M4 pages exist as "Coming soon". Dashboard widgets show sample data.

## 2. The boundary with M3 (say this in the viva)

M3 answers **"What did the student score?"** M4 answers **"What does the result tell us, and what should the student learn next?"**

| Owns | Does not own |
|---|---|
| Topic/question analytics, statuses, progress, recommendations, study plans, readiness, assistant, lecturer analytics, thresholds | Official marks, verification, release (M3) — M4 never writes M3 tables |
| Calculated snapshots in its own tables | Learning content (M2 — ask `ILearningResources`) |
| Deciding *what* to recommend | Delivering it (M5 notifications) |

Topic percentages are **learning indicators, not official marks**. Readiness is a **preparedness indicator, not a pass/fail prediction**. Show both sentences in the UI.

## 3. Data you read (contract section 4.3)

- `v_question_outcomes`, `v_exam_results`, `v_upcoming_exams` (M3), `v_practice_outcomes` (M2), `course_topics`, `courses`, `enrollments`, `student_profiles.preferred_language` (M1).
- **Before M3 is ready:** create `backend/LearnX.Api/Sql/dev/m4_sample_outcomes.sql` that creates **tables** with exactly those view names and columns and fills them with realistic data for the demo student (3 exams, 5 topics, mixed results: Electricity weak ~40%, Photosynthesis strong ~90%). It runs only when `SEED_DEMO_DATA=true`. When M3's views merge, the lead removes these dev tables (`DROP TABLE IF EXISTS` before the views are created).

## 4. Tables

```sql
-- 400_analytics_settings.sql  (single row, editable by admin)
CREATE TABLE analytics_settings (id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  weak_max int NOT NULL DEFAULT 49, needs_improvement_max int NOT NULL DEFAULT 69, good_max int NOT NULL DEFAULT 84,
  w_topic numeric DEFAULT 0.5, w_recent numeric DEFAULT 0.3, w_practice numeric DEFAULT 0.2, weak_penalty numeric DEFAULT 5,
  updated_by int, updated_at timestamptz);
INSERT INTO analytics_settings DEFAULT VALUES;

-- 410_performance.sql  (snapshots, recalculated on result release; can always be rebuilt from the views)
CREATE TABLE topic_performance (student_id int, topic_id int, course_id int, questions_attempted int, questions_correct int,
  percentage numeric(5,2), status varchar(17), previous_percentage numeric(5,2), last_assessed_at timestamptz,
  calculated_at timestamptz DEFAULT now(), PRIMARY KEY (student_id, topic_id));
CREATE TABLE student_performance (student_id int, course_id int, overall_percentage numeric(5,2), assessment_count int,
  trend varchar(15), change numeric(6,2), calculated_at timestamptz, PRIMARY KEY (student_id, course_id));
CREATE TABLE topic_performance_history (id bigint identity PK, student_id int, topic_id int, percentage numeric(5,2), recorded_at timestamptz);

-- 420_recommendations.sql
CREATE TABLE recommendations (id int identity PK, student_id int, course_id int, topic_id int,
  rec_type varchar(17), priority varchar(6), reason varchar(300), status varchar(9) DEFAULT 'NEW',
  created_at timestamptz DEFAULT now(), done_at timestamptz);
CREATE UNIQUE INDEX one_open_rec ON recommendations (student_id, topic_id, rec_type) WHERE status = 'NEW';

-- 430_study_plans.sql
CREATE TABLE study_plans (id int identity PK, student_id int, course_id int, exam_id int, start_date date, end_date date,
  minutes_per_day int, status varchar(9), summary text, ai_worded boolean DEFAULT false, created_at timestamptz DEFAULT now());
CREATE TABLE study_plan_items (id int identity PK, plan_id int REFERENCES study_plans ON DELETE CASCADE, item_date date,
  topic_id int, activity varchar(200), activity_type varchar(10), duration_minutes int, priority varchar(6),
  status varchar(7) DEFAULT 'TODO', link varchar(300), done_at timestamptz);

-- 440_exam_readiness.sql
CREATE TABLE exam_readiness (student_id int, exam_id int, readiness numeric(5,2), level varchar(12), components jsonb,
  calculated_at timestamptz, PRIMARY KEY (student_id, exam_id));
```

## 5. Build steps (guide section 26 order)

### Step 1: Metadata, settings and sample data
- [ ] Migration 400 + `AnalyticsSettings` reader (cached 1 min). `GET/PUT /admin/analytics/settings` (admin; validate `weakMax < needsImprovementMax < goodMax ≤ 100`, weights sum to 1).
- [ ] `Sql/dev/m4_sample_outcomes.sql` as described in section 3.
- [ ] `TopicStatusRules.Classify(percentage, settings)` pure function + unit tests (0, 49, 50, 69, 70, 84, 85, 100).

### Step 2: Question- and topic-level analysis
- [ ] `AnalyticsEngine.RecalculateStudentAsync(studentId, courseId?)`: read outcomes → per topic attempted/correct/percentage/status (keep `previous_percentage`, append history) → per course overall/trend (`IMPROVING` if last − first of the last 3 results ≥ +5 pp, `DECLINING` ≤ −5, else `STABLE`; < 2 results → `NOT_ENOUGH_DATA`).
- [ ] `AnalyticsResultsHandler : IResultsReleasedHandler` → recalc for each student, then step 4 rules. Catch and log its own errors.
- [ ] Admin/dev endpoint `POST /admin/analytics/recalculate` (admin) to rebuild everything (useful after seeding).
- [ ] `GET /me/performance`, `GET /me/topics`, `GET /me/topics/{topicId}` (check enrolment).

### Step 3: Progress
- [ ] History series from `topic_performance_history` and `v_exam_results`; "before / after practice" uses `v_practice_outcomes` (last 14 days) per topic.
- [ ] Frontend `/student/progress`: overall card (percentage + trend arrow + change), line chart of results (Recharts, chart rules in `docs/DESIGN.md`), topic cards grid coloured by status with a text label (never colour only), filter by course; `/student/progress/topics/:topicId`: difficulty and type breakdown bars, history line, recent mistakes, resources list.

### Step 4: Recommendations and priority
- [ ] Rules (contract 9.2): WEAK → REVISE + PRACTICE_EASY (+ FLASHCARDS); NEEDS_IMPROVEMENT → REVISE + PRACTICE_MEDIUM; GOOD/STRONG → PRACTICE_ADVANCED; upcoming exam ≤ 7 days on a weak topic → HIGH + MOCK_EXAM. Reason text in plain words: "Electricity is 42% and your Science exam is in 3 days."
- [ ] Idempotent (unique open recommendation per student/topic/type). Notify `RECOMMENDATION` only for new HIGH items (max 1 notification per student per day).
- [ ] `GET /me/recommendations`, `POST /me/recommendations/{id}/status` (DONE → `RECOMMENDATION_DONE`).

### Step 5: Learning resources in the student's language
- [ ] Use `ILearningResources.ForTopicAsync(topicId, preferredLanguage)` (M2). Language order: preferred → `BI` → others. If M2 has none yet, return links to `/ask-my-course?topicId=` and `/practice?topicId=` so the card is never empty.

### Step 6: "What should I study now?" (signature feature)
- [ ] `GET /me/next-action`: highest score = weakness (100 − percentage) + exam urgency (+30 if ≤ 3 days, +15 if ≤ 7) + recent mistakes (+10) − practiced in last 2 days (−10). Steps: Read → Ask AI tutor → Practice 10 questions → Flashcards.
- [ ] Frontend: big card on `/student/progress` and the student dashboard widget ("Weak topics / next action"): topic, percentage ring, priority chip, reasons list, step buttons.

### Step 7: Study plan
- [ ] `POST /me/study-plan`: rules spread HIGH topics first, alternate revise/practice, one REST or mixed-review day per 7, final day MOCK_EXAM if an exam is chosen, fit `minutesPerDay`. `useAi: true` → AI rewrites `summary` and `activity` texts only; validate same item ids/dates/topics, else keep rule text.
- [ ] `GET /me/study-plan`, `PUT /me/study-plan/items/{id}` (DONE → `STUDY_PLAN_ITEM_DONE`).
- [ ] Frontend `/student/study-plan`: generator form (course, exam, days, minutes/day, "Use AI wording" toggle) → day-by-day timeline with check boxes, progress bar, "Regenerate". Today's items feed the dashboard "Today" timeline.

### Step 8: Exam readiness
- [ ] `GET /me/exam-readiness/{examId}` with the formula in contract 9.2 (weights from settings), save to `exam_readiness`.
- [ ] Frontend `/student/readiness`: pick an upcoming exam → gauge (0–100, level label), components breakdown bars, exam topics with status, advice list, the "not a prediction" note.

### Step 9: AI academic assistant
- [ ] `POST /me/assistant`: build a small JSON of facts (topic names + percentages + statuses, last 3 results, upcoming exam dates, plan progress). **No names, emails or ids.** Prompt: explain in simple words, in the student's preferred language, max 150 words, only using the facts. Return `basedOn` = the fact labels used.
- [ ] Frontend `/student/assistant`: chat-style Q&A with suggested questions ("Why is Electricity weak?", "What should I do this week?"), violet AI accent.

### Step 10: Lecturer analytics
- [ ] Endpoints in contract 9.3; owner check on every course; student insight only if the student is ACTIVE in that lecturer's course (else 404).
- [ ] Frontend `/lecturer/insights`: course picker, KPI row (students, class average, pass rate, assessed), results trend line, distribution bars (4 bands), strongest/weakest topics lists, question analysis table with TOO_HARD/TOO_EASY flags. `/lecturer/heatmap`: students × topics grid (sequential single-hue scale, value in tooltip, status text on hover, table view toggle). `/lecturer/student-insights`: search students → profile (topics, trend, recommendations).
- [ ] Replace dashboard "Class activity" sample with real data.

### Step 11: Security and testing (record in `docs/testing/m4-results.md`)
- [ ] Student A calls any `/me/...` — only own data; there is no endpoint that takes a student id for students.
- [ ] Lecturer A requests course B analytics or a student not in their course → `403`/`404`.
- [ ] Unauthenticated → `401`. Sending `percentage` in any request changes nothing.
- [ ] AI returns a malformed plan → rule-based text kept, nothing invalid saved.
- [ ] Functional table from the guide: 8/10 → 80% GOOD; 4/10 → 40% WEAK; Electricity weak → recommendation; Sinhala student → Sinhala resources first; 42% → 68% = +26 pp; weak + exam in 3 days → HIGH.
- [ ] Unit tests for classify, priority, readiness, plan builder.

### Step 12: M5 hooks and UML
- [ ] Notifications for HIGH recommendations; engagement activities for plan items and recommendations.
- [ ] UML (guide sections 13–20): use case, class diagram, sequences "What should I study now?" and "AI study plan", component and deployment views. Save in `docs/uml/m4/`.

## 6. Pages

| Route | Role |
|---|---|
| `/student/progress`, `/student/progress/topics/:topicId` (new) | student |
| `/student/study-plan`, `/student/readiness`, `/student/assistant` | student |
| `/lecturer/insights`, `/lecturer/heatmap`, `/lecturer/student-insights` | lecturer |
| `/admin/analytics` (optional settings page) | admin |

## 7. Demo script

Student opens Progress: 75% overall, improving +13 pp; Electricity 40% WEAK, Photosynthesis 90% STRONG → "What should I study now?" says Electricity, HIGH, exam in 3 days → opens a Sinhala Electricity note (M2) → generates a 7-day plan with AI wording → readiness 58% "Almost ready" → asks the assistant "Why am I weak in Electricity?" → lecturer opens the heatmap and question analysis.

## 8. Instructions for your AI agent

> Module: M4 Adaptive academic intelligence. Read `docs/plan/README.md`, `docs/plan/API_CONTRACT.md` (sections 1–5, 9, 11–13) and this file.
> Work through the build steps in order, one step per PR. M4 only **reads** M3/M2 data through the agreed views and services; it never writes marks. Use the exact routes and types from the contract. Student endpoints use only `User.GetUserId()`; lecturer endpoints check course ownership. Put all rules (classify, priority, readiness, plan) in pure classes with unit tests and thresholds from `analytics_settings`. AI gets only anonymous numbers and topic names, through `IAiService`; validate its output. Charts follow `docs/DESIGN.md` (validated palette, labels not colour-only). New SQL only in `Sql/4xx_*.sql` and dev data in `Sql/dev/`. Run `dotnet build -warnaserror`, `npm run lint`, `npm run build` after each step and stop.
