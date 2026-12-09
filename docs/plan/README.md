# LearnX implementation plan

This folder is the **single plan** for finishing LearnX. Every member (and every member's AI coding agent) should read it before writing code.

| File | Who reads it | What it is |
|---|---|---|
| `README.md` (this file) | everyone | How we work, the build order, the timeline, the definition of done |
| [`API_CONTRACT.md`](API_CONTRACT.md) | everyone | **The API agreement.** Every route, method, request, response, role and error. Shared tables and cross-module services |
| [`M1-identity.md`](M1-identity.md) | M1 owner | User & platform management (mostly done) |
| [`M2-courses-ai.md`](M2-courses-ai.md) | M2 owner (team lead) | Courses, topics, materials, AI tutor, Ask My Course, summaries, practice, flashcards |
| [`M3-assessment.md`](M3-assessment.md) | M3 owner | Question bank, AI question drafts, exams, online exam, marking, results, integrity, past papers |
| [`M4-analytics.md`](M4-analytics.md) | M4 owner | Topic analytics, weak/strong topics, recommendations, study plan, readiness, lecturer analytics |
| [`M5-engagement.md`](M5-engagement.md) | M5 owner | Notifications, announcements, email, XP/badges/streaks, leaderboard, course registration, cart, manual payment |

Older docs (`docs/TEAM_GUIDE.md`, `docs/API.md`, `docs/DESIGN.md`, `docs/modules/*.md`) are still valid. Where they disagree with this folder, **this folder wins**. The old `docs/PROJECT_PLAN.md` day plan is replaced by the timeline below.

The product name is **LearnX**. Older PDFs say "SriLMS"; never use that name in code or UI.

---

## 1. How to use this plan (members and AI agents)

1. `git checkout dev && git pull`, then create your branch: `feature/m3-question-bank` (module + short feature name).
2. Open **your module file** and work through its "Build steps" **in order**. Each step is small enough for one Pull Request.
3. For every endpoint, copy the exact route, request and response from `API_CONTRACT.md`. **Do not invent new routes or rename fields.** If you need a change, ask the team lead first; the lead updates `API_CONTRACT.md` in the same PR.
4. Tick the checkbox in your module file in the same PR that finishes the step.
5. Open a Pull Request into `dev`. CI must be green. One other member (or the lead) reviews.

### Instructions to paste into your AI coding agent

> You are working on LearnX, a modular-monolith learning management system (React 19 + TypeScript + Vite frontend, ASP.NET Core .NET 10 + Dapper + PostgreSQL 16 backend, Docker Compose).
> Before writing code, read: `docs/plan/README.md`, `docs/plan/API_CONTRACT.md`, `docs/plan/<MY MODULE FILE>.md`, `docs/TEAM_GUIDE.md` and `docs/DESIGN.md`.
> Rules:
> - Only edit files inside my module's folders (`backend/LearnX.Api/Modules/<Module>/`, `frontend/src/modules/<module>/`) and new SQL files in my migration number range. Shared files (`Program.cs`, `Common/`, `app/`, `components/`, `styles/`, older SQL files) need the team lead's approval.
> - Implement routes, request bodies and response shapes **exactly** as written in `API_CONTRACT.md`.
> - Follow the patterns in `Modules/Courses/CoursesController.cs`, `Modules/Identity/*` and `frontend/src/modules/identity/*`.
> - Every endpoint: `[Authorize(Roles = ...)]` + ownership check. The user id comes only from `User.GetUserId()`.
> - SQL always uses `@parameters`. New tables go in a **new** migration file; never edit a merged one.
> - UI uses the existing components (`components/ui.tsx`, `PageHeader`, `Loader`, `useApi`) and CSS tokens. No new UI libraries without asking.
> - Never put API keys in the frontend. AI calls go only through the shared backend `IAiProvider`.
> - Work one "Build step" at a time and stop after each step so I can test and commit.
> - After changes run `cd backend/LearnX.Api && dotnet build -warnaserror` and `cd frontend && npm run lint && npm run build`.

---

## 2. What already exists (dev branch)

- **M1 is complete:** sign-up, sign-in, sessions, roles, password reset, profile, admin user management, lecturer approval, account activity.
- **Shared foundation:** design system, landing page, sign-in pages, role dashboards, sidebar with one section per module, a "Coming soon" page for every planned screen (each lists its features), dashboard widgets with sample data.
- **Shared tables:** `subjects`, `courses`, `course_topics`, `enrollments` (owner M2), `notifications` (owner M5).
- **Shared services:** `CourseAccess`, `INotificationService`, `IActivityLogger`, `IEmailSender`, rate limiter, same-origin (CSRF) check, `{ error }` responses.
- **Demo data** (when `SEED_DEMO_DATA=true`): `student@learnx.local`, `lecturer@learnx.local`, Science and Mathematics, SCI-101 with 3 topics, MAT-101 with 2 topics.

Every planned frontend page already has a route. When you build a page, **replace the `ComingSoon` element in your module's `index.tsx`**, keep the same path, and remove the sample-data widget it replaces.

---

## 3. Phases and build order

Modules depend on each other, so we build in this order. Within a phase, members work in parallel.

```
Phase 0  Foundation (done) ─────────────────────────────────────────────────────────
Phase 1  Shared contracts (lead)         Common/Ai, Common/Files, notification types,
                                         IEngagementService stub, language codes
Phase 2  Core of each module (all)       M2 course/topic/material CRUD   M3 question bank
                                         M5 notifications+announcements  M5 pricing/cart/checkout
                                         M4 metrics on sample M3 data (seed script)
Phase 3  Main flows (all)                M2 AI tutor + Ask My Course     M3 exams + online exam + marking
                                         M5 payment slip + verification  M4 topic analysis + recommendations
Phase 4  Smart features (all)            M2 summary/practice/flashcards  M3 AI drafts + integrity + past papers
                                         M4 study plan, readiness, AI assistant, lecturer analytics
                                         M5 XP, badges, streaks, leaderboard, email preferences
Phase 5  Integration + review prep       end-to-end demo, security tests, UML from real code, README
```

### Dependency graph (who waits for whom)

| Needs | From | Unblock trick until it exists |
|---|---|---|
| Courses, topics, enrolments | M2 | Use the demo data (SCI-101, MAT-101); tables already exist |
| `Common/Ai` (`IAiProvider`) | Lead (Phase 1) | `MockAiProvider` returns fixed JSON; works with no key |
| `Common/Files` (`IFileStorage`) | Lead (Phase 1) | Needed by M2 materials, M3 submissions/past papers, M5 slips |
| Released question outcomes | M3 | M4 uses `Sql/dev/m4_sample_outcomes.sql` (M4 writes it, dev only) and the agreed view `v_question_outcomes` |
| `IEngagementService` | M5 | The lead adds a no-op stub in Phase 1; M5 fills it in Phase 4 |
| Payment → enrolment | M5 | Seeded enrolments are already ACTIVE |
| Upcoming exams for readiness | M3 | View `v_upcoming_exams`; M4 handles "no exam" |

### Timeline

The code review is in the week after **2026-12-08**. There is no fixed sprint length; instead aim for these checkpoints and merge small PRs continuously.

| Checkpoint | Must be merged into `dev` |
|---|---|
| **A: contracts ready** | Phase 1 (lead). Every member has opened their first PR (tables + first endpoint) |
| **B: core works** | Phase 2 for all modules. Each module's main page shows real data instead of "Coming soon" |
| **C: code review ready** | Phase 3 for all modules. Full demo loop works: register → pay → learn → exam → result → analytics → notification |
| **D: final** | Phase 4 and 5. Security tests recorded, UML drawn from the code |

If you fall behind, **finish your Phase 3 "MUST" items before any Phase 4 extra.** A working simple flow beats a broken clever one.

---

## 4. The full demo loop (what we must show)

1. A student signs up (M1) and browses the course marketplace (M5).
2. They add SCI-101 for "2026-12" to the cart, check out, get the reference `REG-2026-00001`, upload a slip (M5).
3. The admin approves the payment; the enrolment becomes ACTIVE; the student gets a notification (M5 → M2).
4. The student opens the course, reads a material, asks "Ask My Course" a question and sees the answer with its source (M2).
5. The student generates flashcards and practice questions (M2).
6. The lecturer approves AI-drafted questions, builds an exam and schedules it; students are notified (M3 → M5).
7. The student takes the online exam; MCQs are marked automatically; the lecturer marks the essay; the result is verified and released (M3).
8. M4 shows the weak topic, "What should I study now?", the readiness indicator and a study plan (M4 → M2 resources).
9. The student earns XP and a badge; the streak goes up; the lecturer sees class analytics and the topic heatmap (M5, M4).

---

## 5. Definition of done (for every step)

- [ ] Routes and JSON exactly match `API_CONTRACT.md`.
- [ ] `[Authorize(Roles=…)]` and an ownership check on every endpoint; tested as the right role, the wrong role, and the right role but the wrong owner.
- [ ] Inputs validated on the backend (`[Required]`, `[StringLength]`, `[Range]`, enum allow-lists).
- [ ] SQL uses parameters; new tables in a new migration file in your range.
- [ ] Important actions recorded with `IActivityLogger` (no secrets, no file contents, no AI prompts with personal data).
- [ ] The page has loading, empty and error states, and works on a phone width (≤ 520 px).
- [ ] The `ComingSoon` route is replaced and sample data for that widget is removed.
- [ ] `dotnet build -warnaserror`, `npm run lint`, `npm run build` pass. CI is green.
- [ ] The module file's checkbox is ticked.

## 6. Git workflow (short version)

- `main`: only the team lead merges, only for the final demo. **Never push to main.**
- `dev`: integration. Everything arrives by Pull Request.
- Branches: `feature/m<N>-<short-name>` (for example `feature/m5-payment-slips`). Docs: `docs/<name>`. Fixes: `fix/m<N>-<name>`.
- Commit messages: `M3: add exam attempt autosave endpoint` (module prefix + what changed, in plain words).
- Pull from `dev` every day and merge it into your branch to keep conflicts small.
- After backend changes locally: `docker compose up -d --build`. **Never delete the Docker volumes of the shared demo machine.**

## 7. Who owns what

| Area | Owner |
|---|---|
| M1 Identity | M1 member |
| M2 Courses & AI Learning, `Common/Ai`, `Common/Files`, shared tables, `API_CONTRACT.md`, merges to `dev` | Team lead (Chithusha) |
| M3 Assessment & Examination | M3 member |
| M4 Adaptive Academic Intelligence | M4 member |
| M5 Engagement, Communication & Course Registration | M5 member |
| Integration testing, final demo | Everyone, led by the team lead |
