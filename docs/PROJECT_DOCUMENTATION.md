# LearnX LMS: Project Documentation

For someone who has never seen LearnX. Read sections 1 to 4 for the big picture, 15 to 17 to run it, 19 to start contributing.

> **Honesty box.** Section 11 separates what was tested, what was only written, and what is a placeholder. The C# backend and the Docker Compose setup were written but **not compiled or run** by the author of this document (the build environment had no .NET SDK). Run section 17 first and report any error.

## 1. Project introduction

LearnX is a learning management system (LMS) for a university software project. Students browse courses and ask to join them, teachers manage who joins, and administrators approve teachers and watch platform statistics.

This release is the **core foundation**: sign-in, three role dashboards, a database, and "Coming Soon" pages for everything not built yet, so five group members can build features in parallel.

## 2. Project objectives

1. A stable, manually testable core: register, sign in, role-based dashboards, teacher approval.
2. A modern Liquid Glass interface used consistently.
3. A structure where each member owns a module with little overlap.
4. Not a goal: finishing the whole LMS (courses content, assessments, payments, AI and so on).

## 3. Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite; hand-written CSS (Liquid Glass theme); tiny built-in router |
| Backend | ASP.NET Core Web API on .NET 10, cookie authentication, Swagger (development only) |
| Database | PostgreSQL 16, Npgsql with plain SQL, numbered SQL migrations |
| Runtime | Docker Compose: `db`, `backend`, `frontend` (nginx) |

## 4. System architecture

```mermaid
flowchart LR
  B[Browser] -->|http://localhost:3000| N[frontend: nginx + React build]
  N -->|/api/* proxied| A[backend: ASP.NET Core API]
  A -->|SQL| D[(PostgreSQL)]
```

The browser only talks to nginx. nginx serves the React app and forwards `/api/*` to the backend, so the sign-in cookie is same-site and no CORS setup is needed. Only the backend talks to the database.

## 5. Microservices architecture

**LearnX is not split into microservices.** It is one API (a *modular monolith*). The brief assumed microservices; the repository never contained any, and splitting now would add cost without benefit.

Instead the API is divided into **modules** (`Modules/Auth`, `Admin`, `Teacher`, `Student`). Each owns its controller, SQL and types, and must not use another module's repository. If a module later needs to become its own service, it can be lifted out along its routes and tables.

## 6. Frontend folder structure

```
frontend/src/
  app/       App.tsx (routing, role guards), Shell.tsx (sidebar + top bar), modules.ts, AuthContext.tsx
  shared/    http.ts, useAsync.ts, router.ts, types.ts, components/ (GlassCard, ComingSoon, DataTable, BarChart, ...)
  styles/    theme.css (Liquid Glass tokens and components)
  features/
    auth/ landing/         sign-in/up, public home
    admin/ teacher/ student/   one folder per role: index.ts (sidebar entries), pages, API calls, README
```

A sidebar entry without `page:` automatically shows the shared **Coming Soon** page. Details: `frontend/README.md`.

## 7. Backend folder structure

```
backend/LearnX.Api/
  Program.cs            wiring: database, cookie auth, secure-by-default authorization, seeding
  Common/               Roles, Statuses, DbExtensions (SQL helpers), ClaimsExtensions
  Database/             DbMigrator, SeedService, Migrations/001_users.sql, 002_core_schema.sql
  Modules/
    Auth/               register, login, logout, me
    Admin/              stats, user lists, teacher approvals, create staff
    Teacher/            dashboard, courses, students, enrolment requests
    Student/            dashboard, published courses, request enrolment
```

Each module folder holds `*Controller.cs` (HTTP), `*Repository.cs` (SQL as `const string`) and `*Models.cs`. Details: `backend/LearnX.Api/Modules/README.md`.

## 8. Database design and ER diagram

```mermaid
erDiagram
  roles ||--o{ users : "has"
  users ||--o| students : "profile"
  users ||--o| teachers : "profile"
  users ||--o| admins : "profile"
  teachers ||--o{ teacher_approval_requests : "requests"
  admins ||--o{ teacher_approval_requests : "reviews"
  teachers ||--o{ courses : "teaches"
  courses ||--o{ course_enrolments : "has"
  students ||--o{ course_enrolments : "requests"
  roles { smallint id PK  varchar name UK }
  users { int id PK  smallint role_id FK  varchar full_name  varchar email UK  text password_hash  varchar status  timestamptz created_at  timestamptz updated_at }
  students { int user_id PK,FK  varchar phone }
  teachers { int user_id PK,FK  varchar subject  varchar qualification }
  admins { int user_id PK,FK }
  teacher_approval_requests { int id PK  int teacher_id FK  varchar status  int reviewed_by FK  varchar review_note  timestamptz reviewed_at }
  courses { int id PK  int teacher_id FK  varchar title  varchar subject  varchar level  text description  numeric price  varchar status }
  course_enrolments { int id PK  int course_id FK  int student_id FK  varchar status  numeric price_at_enrolment }
```

Design notes (all in `002_core_schema.sql`):

- **Roles** are a table; `users.role_id` references it. Emails are unique case-insensitively.
- **Role profiles** (`students`, `teachers`, `admins`) use a composite key `(user_id, role_id)` so a profile row can only exist for a user who really has that role.
- **Status columns** have `CHECK` constraints: users `active|pending|rejected`; requests and enrolments `pending|approved|rejected`; courses `draft|published|archived`.
- A request is `pending` only while `reviewed_by`/`reviewed_at` are empty, and a teacher can have **one** pending request (partial unique index).
- Every table has `created_at` and `updated_at` (kept current by a trigger). `course_enrolments` stores `price_at_enrolment` so later price changes do not rewrite history. Passwords are stored only as ASP.NET Core Identity hashes (PBKDF2).
- Revenue figures are computed from approved enrolments; there is no payments table yet.

## 9. Authentication and authorization

- **Sign-in:** `POST /api/auth/login` checks the password hash and sets an HttpOnly, SameSite=Strict cookie (`learnx_session`, 8 hours). The browser cannot read it from JavaScript.
- **Statuses:** teachers register as `pending` and cannot sign in until an admin approves them (`403` with a clear message); rejected teachers also cannot sign in.
- **Roles on the server:** controllers carry `[Authorize(Roles = ...)]`. In addition, **every endpoint requires sign-in by default** (fallback policy); only register, login and logout are marked anonymous.
- **Ownership:** teacher and student queries always filter by the signed-in user's id from the cookie, never from the request.
- **Frontend guards** (redirect to the right dashboard) are only convenience. The server is the real protection.
- nginx rate-limits `/api/auth/login` and `/api/auth/register`.
- **Known limits:** a cookie stays valid until it expires even if an account changes later (no suspend feature exists yet); no password reset, email verification or multi-factor sign-in; development-only HTTP (see section 14).

## 10. Roles

| Role | Created by | Can do now |
|---|---|---|
| Student | Registers on the website | Dashboard; browse published courses; request to join a course |
| Teacher | Registers, then an admin approves | Dashboard; see own courses and approved students; approve or reject join requests for own courses |
| Admin | First one from `.env`; more via `POST /api/users` | Dashboard statistics; lists of students and teachers; approve or reject teachers |

## 11. Implemented functionality

### 11.1 Completed and tested
Tested means actually executed here, not just written.

| Feature | How it was tested |
|---|---|
| Database migrations: fresh install and upgrade of old accounts | Run on PostgreSQL 16 |
| Constraints (role/profile mismatch, bad status, duplicate pending request, duplicate enrolment, approval without reviewer) | Violations attempted on PostgreSQL; all rejected |
| Every SQL statement in the Admin, Teacher, Student and registration code | Extracted from the C# source, prepared and executed on PostgreSQL with sample data; results checked (counts, revenue by month, ownership check on deciding requests, duplicate handling) |
| Frontend: landing, sign-in, sign-up (student and teacher), role redirects, three dashboards, all list pages, approve/reject flows, Coming Soon pages, mobile menu, no horizontal scroll at phone/tablet width | Real browser (Chromium) driving the built app against an **in-memory fake of the API**, no console errors |

### 11.2 Implemented but not fully tested
| Feature | Why |
|---|---|
| The whole C# backend (controllers, cookie sign-in, authorization attributes, migrator, seeding) | No .NET SDK was available; code was reviewed by reading (no compile errors found) but never compiled or run |
| Real sign-in/cookie behaviour, `403/401` for wrong roles | Same reason; the browser tests used a fake that mimics the rules |
| Docker Compose, nginx proxy and rate limiting, demo seeding | Not run |
| Real frontend-to-backend integration | Only the fake backend was used |

### 11.3 Placeholder features
Everything in section 12 shows the shared Coming Soon page. Also placeholders inside working pages: "Uploaded materials", "Student progress overview", "Learning progress", "Upcoming assessments", "Recent announcements".

### 11.4 Future development tasks
Section 20.

## 12. Coming Soon modules

| Role | Modules |
|---|---|
| Admin | User Management (advanced), Course Management, Financial Management, Reports & Analytics, Platform Settings |
| Teacher | Course Management, Study Materials, Past Papers, Assessments, Student Analytics, Communication |
| Student | My Courses, Study Materials, Past Papers, Assessments, AI Learning, Progress Analytics, Notifications |

## 13. API endpoints

Base URL (through nginx): `http://localhost:3000/api`; directly: `http://localhost:5296/api`. "Role" is who may call it; everything else returns `401` (not signed in) or `403` (wrong role).

| Method and path | Role | Purpose |
|---|---|---|
| `POST /auth/register` | public | Student: signs in (200). Teacher (`role: "teacher"`, needs `subject`, `qualification`): 202, pending approval |
| `POST /auth/login` | public | Sets the cookie; 403 if pending or rejected |
| `POST /auth/logout` | public | Clears the cookie |
| `GET /auth/me` | any signed-in | Current user |
| `GET /admin/stats` | admin | Totals, monthly revenue, 6-month revenue, activities, user breakdown |
| `GET /admin/students`, `GET /admin/teachers` | admin | Lists |
| `GET /admin/teacher-approvals?status=pending\|approved\|rejected\|all` | admin | Requests |
| `POST /admin/teacher-approvals/{id}/approve` and `/reject` | admin | Decide a pending request (404 if not pending) |
| `GET /users`, `POST /users` | admin | All users; create a teacher or admin (active immediately) |
| `GET /teacher/dashboard`, `/courses`, `/students`, `/enrolment-requests` | teacher | Own data only |
| `POST /teacher/enrolment-requests/{id}/approve` and `/reject` | teacher | Only for own courses |
| `GET /student/dashboard`, `/student/courses` | student | Own data; published courses with own status |
| `POST /student/courses/{id}/enrol` | student | Request to join (201; 409 if already requested) |

Swagger UI (development): http://localhost:5296/swagger. `LearnX.Api.http` has ready-made requests.

## 14. Docker configuration

`docker-compose.yml` defines:

- `db` (PostgreSQL 16, volume `db-data`, health check).
- `backend` (built from `backend/LearnX.Api`; waits for a healthy database; port `127.0.0.1:5296`; volume `app-keys` keeps cookie-encryption keys across restarts).
- `frontend` (React build served by nginx on `127.0.0.1:3000`; proxies `/api`).

Settings come from `.env` (copy `.env.example`): `POSTGRES_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, optional `SEED_DEMO_DATA` and `DEMO_PASSWORD`. Ports are bound to your own machine only. **This setup is for local development**: it runs `ASPNETCORE_ENVIRONMENT=Development` over plain HTTP. A public deployment needs HTTPS, production settings and database backups.

## 15. Installation

1. Install Docker Desktop and Git. Start Docker Desktop.
2. `git clone https://github.com/avindu1229/LearnX-LMS.git` and `cd LearnX-LMS`.
3. Check out the branch you want (`git checkout feature/project-documentation` contains everything so far).

## 16. How to run

```bash
cp .env.example .env        # Windows: copy .env.example .env
# edit .env: set POSTGRES_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD
# for ready-made test accounts also set SEED_DEMO_DATA=true and DEMO_PASSWORD=<8+ chars>
docker compose up --build
```

Open http://localhost:3000. Stop with Ctrl+C. Reset all data with `docker compose down -v`.

**Test accounts.** No passwords are stored in the repository. You choose them:

| Account | Email | Password |
|---|---|---|
| Admin | `ADMIN_EMAIL` from `.env` | `ADMIN_PASSWORD` |
| Approved teacher (demo) | `demo.teacher@learnx.test` | `DEMO_PASSWORD` |
| Pending teacher (demo) | `demo.pending.teacher@learnx.test` | `DEMO_PASSWORD` |
| Students (demo) | `demo.student@learnx.test`, `demo.student2@learnx.test` | `DEMO_PASSWORD` |

Demo data only exists when `SEED_DEMO_DATA=true`, and only in Development mode. It also creates sample courses and enrolments (so charts and lists have data). Without it you get a clean system with only the admin.

## 17. How to manually test

Run in order. Tick each box.

1. [ ] `docker compose up --build` finishes with no red errors; http://localhost:3000 shows the landing page.
2. [ ] **Register a student:** Sign up, student tab, 8+ char password. You land on the Student dashboard.
3. [ ] **Log out and log in** again with the same account.
4. [ ] **Register a teacher:** Sign up, "I'm a teacher", fill subject and qualification. You see a "pending approval" message. Try to sign in: you are refused with "waiting for administrator approval".
5. [ ] **Admin:** sign in with the admin account. The dashboard shows the new student and 1 pending approval.
6. [ ] **Approve:** Teacher Approvals, Approve. The request leaves the Pending list and appears under Approved.
7. [ ] **Teacher:** sign in as that teacher; the Teacher dashboard opens. (Without demo data it has 0 courses.)
8. [ ] **Reject path:** register a second teacher, Reject, confirm that teacher cannot sign in.
9. [ ] **Enrolment (needs `SEED_DEMO_DATA=true`):** as `demo.student`, Available Courses, Request to join Chemistry. As `demo.teacher`, Enrolment Requests, Approve. The student's dashboard then shows the course under Continue learning, and the admin's enrolment count rises.
10. [ ] **Navigation:** click every sidebar item for each role. Working pages load; items tagged "Soon" show the Coming Soon page with a back button.
11. [ ] **Database:** `docker compose exec db psql -U learnx -d learnx -c "select id, full_name, email, status from users;"` shows your accounts; `select * from teacher_approval_requests;` shows decisions; `select * from schema_migrations;` shows `001_users.sql` and `002_core_schema.sql`. Passwords must appear only as long hashed strings.
12. [ ] **Unauthorized access** (browser console on http://localhost:3000, or curl):
    - signed out: `fetch('/api/admin/stats').then(r => r.status)` gives **401**
    - signed in as student: same call gives **403**; `/api/teacher/dashboard` gives **403**
    - signed in as teacher: `/api/admin/stats` gives **403**
    - in the address bar, as a student, open `/admin`: you are redirected to `/student`
13. [ ] Resize the browser to phone width: the menu button opens the sidebar; nothing scrolls sideways.

Report any failure with the exact message and which step.

## 18. GitHub branch structure

The work is a **stack**: each branch is built on the previous one, so merge in this order (open pull requests are stacked the same way).

| Order | Branch | Contents |
|---|---|---|
| 0 | `feature/authentication`, `feature/dashboard` | Earlier work: first sign-in and placeholder pages |
| 1 | `feature/core-database` | Migrations, runner, seeding, user repository |
| 2 | `feature/core-api-integration` | Teacher approval, Admin/Teacher/Student APIs, authorization |
| 3 | `feature/liquid-glass-ui` | Theme, shell, Coming Soon, auth pages, module registry |
| 4 | `feature/admin-dashboard` | Admin pages |
| 5 | `feature/teacher-dashboard` | Teacher pages |
| 6 | `feature/student-dashboard` | Student pages |
| 7 | `feature/project-documentation` | This document and guides |

Empty feature branches from the first setup (`feature/user-management`, `course-management`, `assessment`, `communication`, `ai-intelligence`) still exist for the group.
Nothing was committed directly to `main` or `dev`. Start new work from the latest merged branch: `git switch -c feature/<your-feature>`.

## 19. Group member development guidelines

Suggested split for five people (adjust freely):

| # | Area | Branch to start | Starts in |
|---|---|---|---|
| 1 | Course management (admin and teacher create/publish courses, content) | `feature/course-management` | new `Modules/Courses`, replace the Course Management entries |
| 2 | Study materials and past papers | `feature/study-materials` | new `Modules/Materials`, new migration for files |
| 3 | Assessments and results | `feature/assessment` | new `Modules/Assessments` |
| 4 | Communication and notifications (announcements, messages) | `feature/communication` | new `Modules/Communication` |
| 5 | Analytics, reports, financial, AI learning, settings | `feature/ai-intelligence` / `feature/analytics` | new modules; uses read-only queries |

How to start a feature (details in `frontend/README.md` and `backend/LearnX.Api/Modules/README.md`):

1. Branch from the latest integrated branch. Pull often.
2. **Database:** add a new numbered migration; never edit an existing one. Include `created_at`, `updated_at`, foreign keys, `CHECK` for statuses.
3. **Backend:** create `Modules/<Name>/` with controller, repository, models; restrict with `[Authorize(Roles = ...)]`; take the user id from `User.GetUserId()`; keep SQL in `const string`; register the repository in `Program.cs`.
4. **Frontend:** create your pages in the role's `features/<role>/` folder, call the API with `shared/http.ts`, use the shared components, then add `page:` to the sidebar entry to replace Coming Soon.
5. Do not hard-code sample data in working features. Do not depend on another module's internals.
6. Conflict hot spots: `Program.cs` (one line each), `features/<role>/index.ts` (one line each) and the migration number. Keep those edits tiny.
7. Open a pull request describing files changed, how to test, and what is unfinished.

## 20. Future development roadmap

1. **First: run section 17, fix what breaks.** (Compile and Docker issues are most likely here.)
2. Automated tests: SQL tests against a temporary database, API tests with `WebApplicationFactory`, a CI workflow that builds both apps.
3. Course management, then materials and past papers, then assessments (they depend on courses).
4. Notifications and announcements; student/teacher analytics.
5. Payments and the financial module (today revenue is derived from approved enrolments).
6. Account features: password reset, email verification, profile editing, suspend/delete users (re-check status on every request).
7. Production hardening: HTTPS, secrets management, backups, structured logging, remove development settings.
8. AI learning features.
