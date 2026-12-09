# LearnX roadmap: what to build, in which order

Read [`README.md`](README.md) (rules) first. This file says **what** to build **when**, and how each member can keep working without waiting for others.

## 1. What already exists on `dev`

| Area | Status |
|---|---|
| M1 sign-up, sign-in, sessions, roles, password reset/change, profiles, admin user management, lecturer creation and approval, account activity | Built (see `M1-identity.md` for what is still missing) |
| Design system, landing page, sign-in and register pages, app layout with one sidebar section per module | Built |
| Role dashboards (student, lecturer, admin) with hero, KPI row and widgets | Built with **sample data**; M1 owns the dashboard frame, each module makes its own widgets real |
| A "Coming soon" page for every planned screen, listing its features | Built; replace them with real pages |
| Shared tables `subjects`, `courses`, `course_topics`, `enrollments` (M2), `notifications` (M5) | Built |
| Shared services `CourseAccess`, `INotificationService`, `IActivityLogger`, `IEmailSender`, rate limiter, same-origin (CSRF) check | Built |
| Demo data when `SEED_DEMO_DATA=true`: `student@learnx.local`, `lecturer@learnx.local` (password `DEMO_PASSWORD`), Science + Mathematics, SCI-101 (3 topics), MAT-101 (2 topics), the demo student enrolled in SCI-101 | Built |

## 2. Phases

```
Phase 0  Foundation ......................................... done
Phase 1  Shared contracts (team lead) ....................... Common/Web, Common/Files, Common/Ai, Common/Events,
                                                              service stubs, Sql/dev seeding
Phase 2  Core of every module (all, in parallel)
         M1: lecturer self-registration on, emails, student language, all-role security history, real admin dashboard
         M2: subjects, courses, topics, enrolment, material upload/download
         M3: question bank
         M4: settings, sample outcomes, topic analysis
         M5: notification service v2, notification centre, announcements, pricing + marketplace
Phase 3  Main flows (all)
         M1: dashboards fully real for all 3 roles, sessions, security tests
         M2: text extraction + search, AI tutor, Ask My Course
         M3: exams, online exam, marking, results, views for M4
         M4: progress, recommendations, resources, "What should I study now?"
         M5: cart, checkout, slips, payment verification + enrolment activation
Phase 4  Smart features (all)
         M2: summaries, practice, flashcards       M3: AI question drafts, integrity, past papers
         M4: study plan, readiness, AI assistant, lecturer analytics
         M5: XP, badges, streaks, leaderboard, exam reminders
Phase 5  Integration and review prep (all)
         full demo loop, security tests recorded, UML drawn from the real code
```

If time runs short, **finish every Phase 3 item before any Phase 4 item.** A simple working flow beats a clever broken one.

## 3. Who waits for whom (and how not to wait)

| You need | From | Until it exists |
|---|---|---|
| Courses, topics, enrolments | M2 | Use the demo data (SCI-101, MAT-101); the tables already exist |
| `IAiService` | Lead, Phase 1 | `MockAiProvider` returns fixed valid JSON; works with no key |
| `IFileStorage` | Lead, Phase 1 | Needed by M2 materials, M3 uploads/past papers, M5 slips. Build the rest of your step first |
| `NotificationRequest` and the new `NotifyAsync` overloads | Lead stub in Phase 1, M5 real in Phase 2 | The stub forwards to the existing `NotifyAsync(userId, title, message, link)` |
| `IEngagementService` | Lead no-op stub in Phase 1, M5 real in Phase 4 | Call it anyway; the stub does nothing |
| `IResultsReleasedHandler` | Lead, Phase 1 | M4/M5 register handlers; M3 calls them |
| Released results and question outcomes | M3 | M4 creates dev-only tables with the same names and columns as the agreed views (`Sql/dev/400_m4_sample_outcomes.sql`, guarded so it does nothing once the views exist) |
| Payment → enrolment | M5 | Seeded enrolments are ACTIVE; admin can enrol a student (M2 `POST /api/admin/enrollments`) |
| Upcoming exams | M3 | M4 and M5 handle "no exam" |
| Student learning language | M1 | Default `EN` |

## 4. Checkpoints before the code review

The code review is in the week after **2026-12-08**. There is no fixed sprint length; merge small PRs continuously and aim for:

| Checkpoint | Merged into `dev` |
|---|---|
| **A: contracts ready** | Phase 1 (lead). Every member has opened their first PR (first table + first endpoint) |
| **B: core works** | Phase 2 for every module. Each module's main page shows real data instead of "Coming soon" |
| **C: review ready** | Phase 3 for every module. The full demo loop below works end to end |
| **D: final** | Phases 4 and 5. Security tests recorded, UML from the real code |

## 5. The full demo loop (what we show the panel)

1. **M1** A student signs up (chooses Sinhala as learning language). A lecturer applies; the admin approves them; the lecturer signs in. Each lands on their own dashboard.
2. **M5** The new student browses the marketplace, adds SCI-101 for "2026-12" to the cart, checks out, gets reference `REG-2026-00001`, uploads a slip.
3. **M5 → M2** The admin approves the payment; the enrolment becomes ACTIVE; the student gets a notification and an email.
4. **M2** The student opens the course, reads a material, asks "Ask My Course" a question and sees the answer with its source; generates a summary, practice questions and flashcards.
5. **M3** The lecturer approves AI-drafted questions, builds an exam and schedules it; students are notified. The student takes the exam; MCQs are marked automatically; the lecturer marks the essay, verifies and releases results.
6. **M4** The student sees the weak topic, "What should I study now?", readiness and a study plan with resources in Sinhala. The lecturer sees class analytics and the topic heatmap.
7. **M5** The student earns XP and a badge; the streak goes up; the course leaderboard updates.
8. **M1** The admin suspends a test account (its open session ends at once) and shows security activity.

## 6. Who owns what

| Area | Owner |
|---|---|
| M1 Identity & platform: authentication for all 3 roles, accounts, profiles, admin user management, security history, **role dashboards** (`modules/dashboard`) | M1 member |
| M2 Courses & AI learning; shared `Common/` services; shared tables; `API_CONTRACT.md`; merges into `dev` and `main` | Team lead (Chithusha) |
| M3 Assessment & examination | M3 member |
| M4 Adaptive academic intelligence | M4 member |
| M5 Engagement, communication & course registration | M5 member |
| App layout, sidebar, router, design system (`app/`, `components/`, `styles/`, `lib/`) | Team lead; changes by request |
| Integration testing, final demo | Everyone, led by the team lead |
