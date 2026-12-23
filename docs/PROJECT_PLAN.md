# 6-day project plan

**Goal:** by the end of Day 6, every module's **MUST** features work end to end, are connected to each other, pass the security checklists, and can be demonstrated.

Six days is short for the full specification. Build the **MUST** list for your module first. Do anything marked *EXTRA* or *if time* only after your MUST list works.

## Team

| Person | Module | Task list |
|---|---|---|
| Team lead | **M1** User & Platform Management + app layout/dashboards + reviewing and merging PRs | [m1-identity.md](modules/m1-identity.md) |
| Member 2 | **M2** Course & AI Learning | [m2-courses.md](modules/m2-courses.md) |
| Member 3 | **M3** Assessment & Examination | [m3-assessment.md](modules/m3-assessment.md) |
| Member 4 | **M4** Adaptive Academic Intelligence | [m4-analytics.md](modules/m4-analytics.md) |
| Member 5 | **M5** Engagement, Notifications & Course Registration | [m5-engagement.md](modules/m5-engagement.md) |

## What is already done (Day 0)

- Project skeleton: backend, frontend, database, Docker, migrations, and demo data.
- **M1 is complete:**
  - student registration;
  - login and logout with server-side sessions;
  - account statuses, checked on every request;
  - admin-created lecturer accounts with a forced password change;
  - optional lecturer self-registration with admin approval (on by default);
  - forgot and reset password by email, and change password;
  - profiles;
  - admin user search and filter, and status management;
  - Account Activity for users and the admin;
  - rate limiting and account lock-out, CSRF protection, and security headers.
- Role-based layout with dashboards that pick up each module's widgets.
- Shared tables: `subjects`, `courses`, `course_topics`, `enrollments`, `notifications`.
- Shared services: `CourseAccess`, `INotificationService`, `IActivityLogger`, `IEmailSender`.
- Starter pages for every module, marked "Coming soon".

## Dependency order

```
M1 (done) ──► M2 courses/topics/enrolments ──► M3 exams/results ──► M4 analytics
                     ▲                              │                    │
                     └── M5 payment activates ◄─────┴── M5 notifications ◄┘
```

**Nobody waits for anybody.** The demo data already has courses, topics and an enrolled student. M4 can insert fake results into its own tables until M3's results are ready.

## Day by day

### Day 1: set up and design
- **Everyone:**
  - Clone the repo and run `docker compose up --build`.
  - Sign in with the demo accounts and read [TEAM_GUIDE.md](TEAM_GUIDE.md).
- **Everyone:**
  - Finish your module's DB tables as a SQL migration draft, your UML diagrams, and your Figma screens.
  - Post your tables in the group chat so the others can see which columns you will use.
- **Team meeting (30 min):** agree on any change to the shared tables (`courses`, `course_topics`, `enrollments`).
- **M2:** course and topic CRUD API for lecturers.
- **M3, M4, M5:** first migration file and first API endpoint, using the demo data.
- **Team lead:** help everyone get running, and update the theme to the Figma colours.

### Day 2: core backend
- **M2:**
  - Lecturer course and topic management.
  - Student course page.
  - Material upload, with file type and size checks and protected downloads.
- **M3:**
  - Question bank CRUD with search and filter.
  - Question types, difficulty and marks.
- **M4:**
  - Tables for question and topic outcomes.
  - The analytics calculation on seed data.
  - WEAK / GOOD / STRONG rules.
- **M5:**
  - Notification API used by everyone (already started).
  - Announcements.
  - Course list with prices, and the cart.
- **Team lead:** review PRs; merge into `dev` every evening.

### Day 3: core frontend and main flows
- **M2:**
  - Course pages for students and lecturers.
  - Shared `AiService`, owned by M2 with the API key in `.env`.
  - AI tutor or "Ask My Course", basic version.
- **M3:**
  - Exam builder and scheduling.
  - The online exam: server-side timer, autosave and submit.
- **M4:**
  - "What should I study now?"
  - Student progress page.
  - Lecturer class insights.
- **M5:**
  - Payment-slip upload with secure file storage.
  - Admin verification.
  - Approving a payment activates the enrolment.

### Day 4: finish the MUST lists
- **M2:** AI summary and practice questions; flashcards (the extra feature).
- **M3:**
  - Objective questions marked automatically.
  - Descriptive answers marked manually by the lecturer.
  - Results moving from draft to verified to released, with feedback.
- **M4:**
  - Recommendations with priorities.
  - Readiness score.
  - Dashboard widgets.
- **M5:**
  - XP, badges and streaks.
  - Email notifications.
  - Dashboard widgets.
- **Everyone:** replace your "Coming soon" pages and placeholder widgets.

### Day 5: integration
Run the whole flow together. Fix what breaks.
1. The student registers, adds a course to the cart, and uploads a payment slip. **(M1 → M5)**
2. The admin approves the payment, the enrolment becomes ACTIVE, and the student is notified. **(M5 → M2)**
3. The lecturer adds materials and builds an exam; the student is notified. **(M2, M3 → M5)**
4. The student takes the exam; the lecturer marks it and releases the result. **(M3)**
5. Analytics update, a recommendation appears, and the student is notified. **(M3 → M4 → M5)**

### Day 6: testing, fixing and the demo
- Each person runs their module's **security testing checklist** from its spec:
  - role checks;
  - changing IDs in URLs (IDOR);
  - suspended users;
  - file access;
  - exposure of answer keys.
- Fix bugs only; add no new features.
- Write the demo script, take screenshots, and finish the documents.
- The team lead merges `dev` into `main` and tags the demo version.

## Daily routine

- **Morning (10 min call):** what I finished, what I am doing today, what is blocking me.
- **During the day:** small commits; push your branch.
- **Evening:** open a PR into `dev`. The team lead reviews and merges, and everyone pulls `dev` the next morning.

## Scope decisions

| Decision | Why |
|---|---|
| Modular monolith, not microservices | The M1 spec, section 9, and the M2 spec say a second-year project should use frontend + backend + database |
| Lecturers apply, and an admin approves them | An admin can also create a lecturer. Set `LECTURER_SELF_REGISTRATION=false` in `.env` to turn applications off |
| One super admin creates the other admins | The admin from `ADMIN_EMAIL` is the super admin. Everyone uses the same sign-in page |
| Payment by uploaded slip, with no payment gateway | As in the M5 spec |
| AI is called only from the backend; AI output is a draft until a lecturer approves it | As in the M2 and M3 security sections |
