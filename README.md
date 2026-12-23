# LearnX LMS

LearnX (SriLMS) is a learning management system for students, lecturers and administrators. It is a second-year group project with five modules:

| Module | Area | Folder (backend / frontend) |
|---|---|---|
| **M1** | Users, login, roles, account status, security activity | `Modules/Identity` · `src/modules/identity` |
| **M2** | Courses, topics, materials, AI tutor, flashcards | `Modules/Courses` · `src/modules/courses` |
| **M3** | Question bank, exams, marking, results | `Modules/Assessment` · `src/modules/assessment` |
| **M4** | Topic analytics, weak/strong topics, study recommendations | `Modules/Analytics` · `src/modules/analytics` |
| **M5** | Notifications, announcements, XP/badges, course registration, payments | `Modules/Engagement` · `src/modules/engagement` |

**Stack:**
- React 19, TypeScript and Vite for the frontend.
- ASP.NET Core (.NET 10) API using Dapper for SQL.
- PostgreSQL 16.
- Docker Compose to run everything together.

It is **one backend, one database and one frontend** (a "modular monolith"), as the module specs recommend; there are no microservices.

> 📘 New to the team? Read **[docs/TEAM_GUIDE.md](docs/TEAM_GUIDE.md)** before you write code.
> 📅 The schedule and who builds what: **[docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md)**.
> 🧩 Your module's task list: **[docs/modules/](docs/modules/)**.

---

## Quick start (Docker, recommended)

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
cp .env.example .env      # then open .env and fill in the passwords
docker compose up --build
```

| What | Where |
|---|---|
| The app | http://localhost:3000 |
| API documentation (Swagger) | http://localhost:5296/swagger |
| Test email inbox (password-reset emails) | http://localhost:8025 |
| PostgreSQL (for pgAdmin / DBeaver) | `localhost:5432`, using the user and password from `.env` |

The first time it starts, the backend:
- creates all tables from `backend/LearnX.Api/Sql/*.sql`;
- creates the admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` and makes it the super admin;
- if `SEED_DEMO_DATA=true`, creates demo data.

### Remove the demo data

1. Make a backup of the database.
2. Set `SEED_DEMO_DATA=false` in `.env`, or the demo data comes back at the next start.
3. Run `tools/remove-demo-data.sql` (the command is at the top of that file). It keeps admins and every real account and course.

### Demo accounts (when `SEED_DEMO_DATA=true`)

| Role | Email | Password |
|---|---|---|
| Admin | your `ADMIN_EMAIL` | your `ADMIN_PASSWORD` |
| Lecturer | `lecturer@learnx.local` | your `DEMO_PASSWORD` |
| Student | `student@learnx.local` | your `DEMO_PASSWORD` |

The demo data adds:
- the subjects Science and Mathematics;
- the courses SCI-101 and MAT-101, with topics;
- an enrolment for the demo student;
- a welcome notification.

This lets you start your module without waiting for the others.

---

## Running without Docker (faster while coding)

Start only the database and the mail catcher in Docker, then run the backend and frontend on your machine:

```bash
docker compose up -d db mailpit

# Terminal 1: backend on http://localhost:5296 (reads ../../.env automatically)
cd backend/LearnX.Api
dotnet run

# Terminal 2: frontend on http://localhost:5173 (forwards /api to the backend)
cd frontend
npm install
npm run dev
```

Requirements:
- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js 22+](https://nodejs.org/)

---

## Project structure

Looking for something? See [docs/CODE_MAP.md](docs/CODE_MAP.md). Writing code? Follow [docs/CODE_STYLE.md](docs/CODE_STYLE.md).

```
backend/LearnX.Api/
  Program.cs              ← the start of the backend
  Startup/                ← wiring: database, auth cookie, limits, services
  Common/                 ← shared by every module (do not duplicate these)
    Security/             ← Roles, CurrentUser (User.GetUserId()), password rules, session checks
    Activity/             ← IActivityLogger: security/audit log
    Notifications/        ← INotificationService: send a notification from any module
    Database/             ← migration runner, demo data
    Email/  Web/  Config/
  Modules/
    Identity/             ← M1: sign-in, profile, admin
    Courses/              ← M2: courses, materials, AI, flashcards
    Assessment/           ← M3: questions, exams, marking, results
    Analytics/            ← M4: progress, study plans, class reports
    Engagement/           ← M5: notifications, badges, payments
    Dashboard/            ← the three dashboards
  Sql/                    ← numbered migrations: 001_identity.sql, 002_courses_core.sql, …

frontend/src/
  app/                    ← router, layout, auth context, module registry
  components/             ← Button, FormFields, Card, Badge, Messages… (use these)
  lib/api.ts              ← api.get/post/put: the only way to call the backend
  lib/useApi.ts           ← load data in a page
  styles/theme.css        ← colours and fonts (change here to match Figma)
  modules/<module>/       ← each module's pages, API calls and dashboard widgets
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `relation "users" already exists`, or other migration errors after pulling | Your database volume is from the old version of the project. Reset it with `docker compose down -v`, then `docker compose up --build`. **This deletes local data.** |
| `port is already allocated` | Old containers are still running. Stop them with `docker ps`, then `docker stop <name>`. |
| No admin account | Check `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. The password needs 8+ characters with a letter and a number. Then restart the backend. |
| Password-reset email not arriving | Open http://localhost:8025. All emails are caught there; nothing is really sent. |
| `401` from the API in Swagger | First call `POST /api/auth/login` in Swagger; the cookie is then used for the other calls. |
