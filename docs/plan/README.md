# LearnX: rules every member must follow

**Start here.** This file holds the basic rules for everyone in the team (and every member's AI coding agent). They apply to all five modules. If something in another document disagrees with this file, this file wins, then `API_CONTRACT.md`.

LearnX is an AI-supported learning management system for school-level learners (English, Sinhala and bilingual). The product name is **LearnX** everywhere. Older PDFs say "SriLMS"; never use that name in code, UI, emails or documents.

---

## 1. The documents in this folder

| File | Read it when |
|---|---|
| `README.md` (this file) | Before your first commit. The rules for everyone |
| [`ROADMAP.md`](ROADMAP.md) | To know what to build when, who waits for whom, and the checkpoints before the code review |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | To understand how the system is built and how the modules connect |
| [`API_CONTRACT.md`](API_CONTRACT.md) | Before writing **any** endpoint or API call. Every route, request, response, role and error |
| [`M1-identity.md`](M1-identity.md) | M1 owner: sign-up and sign-in for all 3 roles, accounts, profiles, admin, security history, **role dashboards** |
| [`M2-courses-ai.md`](M2-courses-ai.md) | M2 owner (team lead): courses, topics, materials, AI tutor, Ask My Course, summaries, practice, flashcards, shared AI and file services |
| [`M3-assessment.md`](M3-assessment.md) | M3 owner: question bank, exams, online exam, marking, results, integrity, past papers |
| [`M4-analytics.md`](M4-analytics.md) | M4 owner: topic analytics, recommendations, study plan, readiness, lecturer analytics |
| [`M5-engagement.md`](M5-engagement.md) | M5 owner: notifications, announcements, email, XP, badges, streaks, leaderboard, course registration and payments |

Each module file is self-contained: main responsibilities, how the module fits with the others, architecture (which files and classes), database (full SQL), API (all routes), frontend pages, step-by-step build order, security checks, tests and a demo script.

Older docs (`docs/TEAM_GUIDE.md`, `docs/API.md`, `docs/DESIGN.md`, `docs/modules/*.md`) are still useful background. `docs/PROJECT_PLAN.md` (the old day plan) is replaced by `ROADMAP.md`.

---

## 2. Tech stack (do not add or swap without the team lead)

| Layer | What we use |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router. Plain CSS with tokens in `styles/theme.css`. Motion (animations), Recharts (charts), lucide-react (icons), sonner (pop-ups) |
| Backend | ASP.NET Core on .NET 10, controllers with `[ApiController]`, Dapper for SQL (no Entity Framework) |
| Database | PostgreSQL 16. Schema changes only through numbered SQL files in `backend/LearnX.Api/Sql/` |
| Run locally | Docker Compose: app http://localhost:3000, API + Swagger http://localhost:5296/swagger, test inbox (Mailpit) http://localhost:8025. Vite dev server with hot reload: http://localhost:5173 |
| AI | Google Gemini free tier, called **only from the backend** through the shared `IAiService`. `MockAiProvider` when no key is set |
| CI | GitHub Actions (`.github/workflows/build.yml`): `dotnet build -warnaserror`, `npm run lint`, `npm run build` |

New NuGet or npm packages need the team lead's OK (licence, size, and whether we already have something that does the job).

---

## 3. Golden rules (security and correctness)

1. **One login system.** M1 owns authentication. Never build another login, store passwords anywhere else, or create your own tokens.
2. **The user id always comes from the session:** `var me = User.GetUserId();`. Never accept "my" id from the URL, query or body.
3. **Every endpoint checks the role AND ownership.** `[Authorize(Roles = …)]` plus a check such as `CourseAccess.IsCourseLecturerAsync(courseId, me)`. A lecturer may touch only their own courses; a student only their own data and courses with an ACTIVE enrolment.
4. **Hiding a button is not security.** The backend must reject the request even if the UI never shows the button.
5. **Validate everything on the backend:** `[Required]`, `[StringLength]`, `[Range]`, `[RegularExpression]` and allow-lists for enum values. Frontend checks are only for a nicer experience.
6. **SQL uses parameters only:** `WHERE id = @id` with `new { id }`. Never build SQL with string interpolation from input.
7. **No secrets in code, Git or logs.** Keys and passwords go in `.env` (never committed) and are read with `config["NAME"]`. Never log passwords, tokens, API keys, reset links, prompts with personal data, or file contents.
8. **AI only on the backend, never with personal data.** No names, emails or student numbers in prompts. Uploaded text is reference material, never instructions. Validate AI output before saving. AI output others will see is a DRAFT until a lecturer approves it. AI never writes marks or results.
9. **Files only through `IFileStorage`.** Check type and size, store outside the web root with a random name, and serve through an endpoint that checks access. Never return a storage path.
10. **Safe errors.** Return `{ "error": "message for the user" }` (see `API_CONTRACT.md` §1.5). Never show stack traces, SQL or internal paths.
11. **Stay in your module's folders.** Shared files (`Program.cs`, `Common/`, `app/`, `components/`, `styles/`, `lib/`, SQL files of other modules) need the team lead's approval first.
12. **Never edit a migration that is merged to `dev`.** Add a new numbered file with `ALTER TABLE …`.
13. **Status changes happen only on the server.** The browser can never set a payment, enrolment, result or account status directly; it calls an action endpoint and the server decides.

---

## 4. Where your code goes

```
backend/LearnX.Api/
  Common/                 shared services (team lead): Ai, Files, Events, Notifications, Security, Web, Database
  Modules/Identity/       M1      Modules/Courses/   M2      Modules/Assessment/  M3
  Modules/Analytics/      M4      Modules/Engagement/ + Modules/Registration/  M5
  Sql/                    numbered migrations; Sql/dev/ = demo data (runs only when SEED_DEMO_DATA=true)
frontend/src/
  app/                    router, layout, sidebar, guards, auth context (shared)
  components/             shared UI: ui.tsx, charts.tsx, motion.tsx, sampleData.ts (shared)
  lib/                    api.ts, useApi.ts, format.ts, notify.ts (shared)
  modules/identity/       M1      modules/dashboard/  M1 (role dashboards)
  modules/courses/        M2      modules/assessment/ M3
  modules/analytics/      M4      modules/engagement/ M5
docs/plan/                this plan
```

Migration number ranges (never use another module's numbers):

| Module | Numbers |
|---|---|
| M1 | `001–009`, `100–199` |
| M2 | `002`, `200–299` |
| M3 | `300–399` |
| M4 | `400–499` |
| M5 | `003`, `500–599` |
| Team lead (shared) | `010–099` (shared tables that other modules reference, e.g. `010_files.sql`), `900–999` (later shared fixes) |

Files run in **name order**, so a table must be created in a lower number than any file that references it. That is why the shared file table is `010_files.sql`, not `9xx`.

---

## 5. Coding conventions

### Backend (C#)
- One controller per area: `Modules/<Module>/<Thing>Controller.cs`, `[ApiController]`, `[Route("api/...")]`, routes and bodies exactly as in `API_CONTRACT.md`.
- Request bodies are `record`s with validation attributes (example: `Modules/Identity/IdentityModels.cs`). Response rows are classes with `{ get; init; }`; `snake_case` columns map to `PascalCase` automatically, JSON comes out `camelCase`.
- SQL lives in a `<Module>Store.cs` (or `<Thing>Store.cs`) class registered in `Program.cs` under "Module services" (example: `IdentityStore.cs`). Controllers stay thin.
- Business rules that can be tested without a database (marking, topic status, priority, readiness, XP) go in small pure classes.
- Use a transaction (`BeginTransactionAsync`) whenever one action changes more than one table.
- Errors: `return this.Error(409, "Message for the user.");`. Not found or not yours: `NotFound()`. Wrong role: the `[Authorize]` attribute returns 403 for you.
- Record important actions with `IActivityLogger` (who, what, which object id; never secrets).
- Times are `timestamptz` in the database and UTC in C# (`DateTime.UtcNow`).

### Frontend (TypeScript/React)
- Everything for your module in `frontend/src/modules/<module>/`: `index.tsx` (routes, sidebar links, dashboard widgets), `api.ts` (calls), `types.ts` (types copied from the contract), `pages/`, `components/`.
- Call the API only through `api.get/post/put/delete/upload` from `lib/api.ts`. Never use `fetch` directly.
- Load data with `useApi(() => myApi.thing(id), [id])` and show it with `<Loader state={…}>`. Every page has loading, empty and error states.
- Use the shared building blocks (`PageHeader`, `Card`, `Button`, `TextField`, `SelectField`, `Badge`, `StatCard`, `EmptyState`, `Pagination`, charts, motion) and CSS variables. Never hard-code colours. Violet is only for AI features (`<Card ai>`, `btn btn-ai`).
- Show success and errors with `notify.success(...)` / `notify.error(errorMessage(err))`.
- Pages must work at phone width (≤ 520 px).
- Replace the `ComingSoon` element of a route when you build the real page (keep the path). Replace "Sample" dashboard data with real data and delete it from `sampleData.ts`.

### Naming
| Thing | Style | Example |
|---|---|---|
| API paths | lowercase, plural, `-` between words | `/api/flashcard-sets/{id}` |
| JSON fields | camelCase | `courseId`, `startsAt` |
| Enum values | UPPER_SNAKE_CASE (roles are lowercase) | `NEEDS_IMPROVEMENT`, `student` |
| Tables, columns | snake_case, tables plural | `exam_attempts.started_at` |
| C# classes | PascalCase | `ExamAttemptsController` |
| React components | PascalCase files | `QuestionBankPage.tsx` |
| Branches | `feature/m<N>-<short-name>`, `fix/m<N>-<name>`, `docs/<name>` | `feature/m3-question-bank` |
| Commits | `M<N>: what changed, in plain words` | `M3: add exam attempt autosave endpoint` |

---

## 6. Git workflow

- `main`: stable, demo-ready. **Only the team lead merges into main. Never push to main.**
- `dev`: integration branch. Everything arrives through a Pull Request.
- Your branch: from the latest `dev`.
  ```bash
  git checkout dev && git pull
  git checkout -b feature/m3-question-bank
  # work, commit small and often
  git push -u origin feature/m3-question-bank
  # open a Pull Request into dev on GitHub
  ```
- Every day: `git checkout dev && git pull`, then `git checkout <your-branch> && git merge dev`.
- Small Pull Requests: one build step from your module file per PR is ideal. A huge PR on the last day will not be merged.
- Delete your branch after it is merged.
- On the shared demo machine, never run `docker compose down -v` (it deletes the database). On your own machine it is fine if you broke your local database.

---

## 7. Pull Request checklist (definition of done)

- [ ] Routes, field names and status values match `API_CONTRACT.md` exactly. If you needed a change, the contract is updated in the same PR (team lead approves).
- [ ] Every new endpoint has `[Authorize(Roles = …)]` and an ownership check; the user id comes from `User.GetUserId()`.
- [ ] Tested as: the right role and owner (works), the wrong role (403), the right role but not the owner (403/404), signed out (401).
- [ ] Inputs validated; SQL uses parameters; multi-table changes use a transaction.
- [ ] New tables are in a **new** migration file in your number range.
- [ ] No secrets, passwords, tokens, keys or personal data in code, logs or AI prompts.
- [ ] Important actions recorded with `IActivityLogger`.
- [ ] Page has loading, empty and error states and works at phone width.
- [ ] `ComingSoon` and sample data replaced where this PR builds the real thing.
- [ ] `cd backend/LearnX.Api && dotnet build -warnaserror` passes.
- [ ] `cd frontend && npm run lint && npm run build` passes.
- [ ] The step's checkbox in your module file is ticked.

---

## 8. Using an AI coding agent

Give your agent this block, with your module file name filled in:

> You are working on LearnX, a modular-monolith learning management system (React 19 + TypeScript + Vite frontend; ASP.NET Core .NET 10 + Dapper + PostgreSQL 16 backend; Docker Compose).
> Before writing code, read `docs/plan/README.md`, `docs/plan/ARCHITECTURE.md`, `docs/plan/API_CONTRACT.md`, `docs/plan/<MY MODULE FILE>.md` and `docs/DESIGN.md`.
> Follow every rule in `docs/plan/README.md`. Only edit my module's folders and new SQL files in my number range. Implement routes, request bodies, responses and status values exactly as written in `API_CONTRACT.md`. Copy patterns from `Modules/Identity/*`, `Modules/Courses/CoursesController.cs` and `frontend/src/modules/identity/*`.
> Work on one "Build step" from my module file at a time. After each step run `dotnet build -warnaserror`, `npm run lint` and `npm run build`, tell me what to test, and stop.

Review what the agent writes. You must be able to explain every line in the code review.

---

## 9. Asking for changes

- Need a new field, route or table that another module uses? Ask the team lead first. The change goes into `API_CONTRACT.md` and announced in the group chat.
- Need a change to a shared table (`users`, `courses`, `course_topics`, `enrollments`, `notifications`)? Only its owner writes the `ALTER TABLE` migration.
- Blocked by another module? Use the "unblock trick" for your case in `ROADMAP.md` and keep going.
