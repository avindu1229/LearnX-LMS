# LearnX architecture

> **Note:** this is the plan from before the code was written, so some file names here are different now. For today's files, see [CODE_MAP.md](../CODE_MAP.md).

How the whole system is built, and how the five modules fit together. Each module file repeats the part that concerns it.

## 1. Big picture

LearnX is a **modular monolith**: one backend program and one database, split into modules by folder and by table ownership. It is simpler to run and test than microservices, and the module borders are still clear.

```
 Browser (React app)
    │  HTTPS, cookie "learnx_session"
    ▼
 nginx (frontend container, port 3000)
    ├── /            → the built React app (static files)
    └── /api/...     → backend:8080   (extra rate limit on /api/auth/login|register|forgot|reset)
          ▼
 ASP.NET Core API (backend container, port 5296 on your PC)
    Middleware, in this order:
      forwarded headers → exception handler (safe errors) → security headers
      → same-origin check (CSRF) → rate limiter → cookie authentication
      → session validator (session still valid? account still ACTIVE?)
      → "must change password" gate → authorization ([Authorize(Roles=...)])
    Controllers (one folder per module) → Stores/services (SQL with Dapper) → PostgreSQL 16
    Shared services in Common/: AI, files, notifications, activity log, email, events
          │                         │                        │
          ▼                         ▼                        ▼
     PostgreSQL (db)       Mailpit (test email, 8025)   Gemini API (AI, server only)
```

Everything runs with `docker compose up -d --build`. Data lives in Docker volumes: `db-data` (database), `app-keys` (cookie encryption keys) and, from Phase 1, `storage` (uploaded files).

## 2. The modules and their jobs

| Module | Short name | One-line job | Backend folder | Frontend folder |
|---|---|---|---|---|
| M1 | Identity & platform | Who are you, what may you do, your account, your dashboard | `Modules/Identity` | `modules/identity`, `modules/dashboard` |
| M2 | Courses & AI learning | TEACH ME: courses, topics, materials, AI tutor, grounded answers, practice, flashcards | `Modules/Courses` | `modules/courses` |
| M3 | Assessment | TEST ME: question bank, exams, online exam, marking, results | `Modules/Assessment` | `modules/assessment` |
| M4 | Adaptive intelligence | UNDERSTAND ME: what the results mean and what to learn next | `Modules/Analytics` | `modules/analytics` |
| M5 | Engagement & registration | MOTIVATE & INFORM: notifications, announcements, XP, registration and payment | `Modules/Engagement`, `Modules/Registration` | `modules/engagement` |

## 3. How modules depend on each other

```
            M1 Identity (sessions, roles, account status, users)
             │  used by everyone
             ▼
   ┌──────── M2 Courses (subjects, courses, topics, enrollments, CourseAccess) ────────┐
   │          ▲ IEnrollmentService.ActivateAsync          │ ILearningResources        │
   │          │                                           ▼  v_practice_outcomes     │
   │         M5 ── payment approved ───────┐             M4 Analytics               │
   │          ▲  ▲ IEngagementService      │              ▲ reads views only        │
   │          │  └──────────── M2, M3, M4  │              │                         │
   │          │ INotificationService       │             M3 Assessment ─────────────┘
   │          └─────────────── M1..M4      │               (questions, exams, results,
   │                                       │                v_question_outcomes, v_exam_results,
   │                                       │                v_upcoming_exams; IResultsReleasedHandler → M4, M5)
   └───────────────────────────────────────┘
```

Rules for crossing borders:
1. **Read** another module's data with SQL joins on its tables or its agreed views (listed in `API_CONTRACT.md` §4). Never **write** another module's tables.
2. To make another module **do** something, call its shared C# interface (in-process), for example `IEnrollmentService`, `INotificationService`, `IEngagementService`. Never call your own backend over HTTP.
3. Events that many modules care about (results released) go through `IResultsReleasedHandler`: M3 calls every registered handler after its transaction commits; each handler catches its own errors.
4. The frontend of one module may link to another module's pages, but calls only the endpoints listed in the contract.

## 4. Backend structure inside a module

```
Modules/Assessment/
  QuestionsController.cs     routes, [Authorize], ownership checks, calls the store
  ExamsController.cs
  AttemptsController.cs
  AssessmentModels.cs        request records (validated) and response rows
  QuestionStore.cs           SQL (Dapper), transactions
  ExamStore.cs
  Marking/AutoMarker.cs      pure rules, unit-testable, no database
  AttemptExpiryService.cs    BackgroundService (if the module needs a timer job)
  README.md                  short notes for the next developer
```

- Register stores and services in `Program.cs` under "Module services" (ask the lead; one line each).
- Background jobs: `BackgroundService` classes, registered with `AddHostedService<...>()`. Planned jobs: M2 text extraction queue, M3 attempt expiry (every 60 s), M5 email queue and exam reminders (every 15 min).
- Pure rule classes get unit tests (a test project `backend/LearnX.Tests` is added by the lead in Phase 1 with xUnit).

## 5. Frontend structure

- `app/modules.ts` lists every module's `AppModule` (routes, sidebar links, dashboard widgets). Members edit only their own `modules/<module>/index.tsx`.
- `app/router.tsx` builds the routes. Public pages (landing, login, register, forgot/reset password) are M1's. Signed-in pages are wrapped by guards that check the role.
- `app/AppLayout.tsx` draws the sidebar (one foldable section per module, M1–M5), the header (search, notifications bell, user menu) and the page.
- `modules/dashboard` (owned by M1) shows the role dashboard: hero, KPI row and the widgets every module registers for that role, laid out in columns.
- `lib/api.ts` is the only way to call the backend. It sends the cookie, turns errors into `ApiError`, and signs the user out on 401.

```
modules/assessment/
  index.tsx        routes, nav, widgets for this module
  api.ts           assessmentApi = { questions: (courseId) => api.get<Paged<Question>>(...), ... }
  types.ts         types copied from API_CONTRACT.md
  pages/           one file per page (QuestionBankPage.tsx, TakeExamPage.tsx, ...)
  components/      pieces used by several pages
  widgets.tsx      dashboard cards
```

## 6. Authentication and authorisation flow

1. `POST /api/auth/login` checks the bcrypt hash, the lockout and the account status, creates a row in `user_sessions` and sets the HttpOnly, SameSite=Strict cookie `learnx_session` (8 hours).
2. On every request the session validator checks that the session row is not revoked or expired and that the account is still `ACTIVE`. Suspending a user revokes their sessions, so they are signed out at once.
3. `[Authorize(Roles = ...)]` checks the role. The controller then checks ownership (`CourseAccess`, or `WHERE user_id = @me`).
4. The frontend calls `GET /api/auth/me` on start-up and routes the user to `/student/dashboard`, `/lecturer/dashboard` or `/admin/dashboard`.

## 7. Data and migrations

- Every table has one owner module (`API_CONTRACT.md` §4.2). Ids are `integer GENERATED ALWAYS AS IDENTITY` (or `bigint` for high-volume logs). Users link with `REFERENCES users (id)`.
- On start-up `DbMigrator` runs every new file in `Sql/` once, in name order, and records it in `schema_migrations`. Then `DevSeeder` creates the first admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD` and, if `SEED_DEMO_DATA=true`, demo accounts, courses and the files in `Sql/dev/`.
- Status columns use `CHECK (status IN (...))` with the values in `API_CONTRACT.md` §3.

## 8. Cross-cutting flows

**File upload** → controller → `IFileStorage.SaveAsync` (extension + file signature + size check, random name under `FILE_STORAGE_PATH`) → `stored_files` row → the module stores the file id → downloads go through the module's endpoint, which checks access and streams the file.

**AI call** → controller (rate limit `ai`) → module builds a prompt (rules in the system prompt, course text only as reference, no personal data) → `IAiService.RunAsync` (daily quota, timeout, fallback model, usage log) → `GeminiProvider` or `MockAiProvider` → module validates the output → saves as DRAFT where needed → returns.

**Notification** → any module calls `INotificationService` → row in `notifications` (category, link, reference) → if email is wanted and the user's preference allows, the email queue sends it through `IEmailSender` (Mailpit in development).

**Learning activity** → M2/M3/M4 call `IEngagementService.RecordActivityAsync` → M5 adds XP once per source, updates the streak, checks badges.

## 9. Configuration (`.env`, never committed)

| Name | Used by | Example / default |
|---|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | database | `learnx` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | first admin (M1) | – |
| `SEED_DEMO_DATA`, `DEMO_PASSWORD` | demo data | `true` |
| `LECTURER_SELF_REGISTRATION` | M1 (maps to `Features__LecturerSelfRegistration`) | `true` after M1 step 1 |
| `APP_BASE_URL` | links in emails | `http://localhost:3000` |
| `FILE_STORAGE_PATH` | `IFileStorage` | `/app/storage` |
| `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, `AI_DAILY_LIMIT_STUDENT`, `AI_DAILY_LIMIT_LECTURER`, `AI_TIMEOUT_SECONDS` | `IAiService` | `mock` when no key |
| `PAYMENT_BANK_NAME`, `PAYMENT_ACCOUNT_NAME`, `PAYMENT_ACCOUNT_NUMBER`, `PAYMENT_BRANCH`, `PAYMENT_LECTURER_VERIFY` | M5 | fake values in `.env.example` |

Every new setting is added to `.env.example` (with an empty or fake value) and to `docker-compose.yml` in the same PR.
