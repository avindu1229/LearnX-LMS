# The three dashboards

Every file in one line. The text comes from the comment at the top of each file.

## Backend: `backend/LearnX.Api/Modules/Dashboard/`

### Top folder

| File | What it does |
|---|---|
| `AdminDashboard.cs` | Collects everything on the admin home page. |
| `AdminLiveFeed.cs` | The newest things that happened in LearnX. Names are short ("Kasun P.") and marks are never shown. |
| `DashboardController.cs` | One call per role that fills the dashboard cards with real numbers. A student sees only their own data and a lecturer only their own courses. |
| `DashboardModule.cs` | The three home pages. This list tells ASP.NET which classes it may create. |
| `LearningCalendar.cs` | Turns "how many activities on each day" into the shapes that the dashboard charts need. |
| `LecturerDashboard.cs` | Collects everything on the lecturer home page. |
| `LecturerNumbers.cs` | All counts for the lecturer home page, only from the lecturer's own courses. |
| `LecturerTodayList.cs` | The "Today" list of a lecturer: coming exams, and exams with answers to mark. |
| `SriLankaTime.cs` | Pieces of SQL for "today" and "this week" in Sri Lanka time. The week starts on Monday. |
| `StudentDashboard.cs` | Collects everything on the student home page. |
| `StudentTodayList.cs` | The "Today" list of a student: exams of the next 7 days and today's study plan tasks. |
| `StudentWeek.cs` | The number cards and the weekly goal on the student home page. |
| `SystemHealth.cs` | The "System health" card: database, sessions, AI and email. It never shows a password or key. |
| `TodayItem.cs` | One line of the "Today" list. Kind: exam, task or ai. State: done, now or later. |

## Frontend: `frontend/src/modules/dashboard/`

### Top folder

| File | What it does |
|---|---|
| `DashboardPage.tsx` | One dashboard for every role: a welcome banner, then cards from each module's `widgets` list. Members add their dashboard card in their own module file — not here. |
| `index.tsx` | The pages, sidebar links and dashboard cards of this module. |

### api

| File | What it does |
|---|---|
| `dashboardApi.ts` | Calls for the dashboards: one per role (backend: Modules/Dashboard). |

### hero

| File | What it does |
|---|---|
| `AdminPanel.tsx` | On the right for admins: if the system is healthy. |
| `DashboardHero.tsx` | The animated welcome banner at the top of every dashboard. |
| `HeroGreeting.tsx` | The date, the greeting and two buttons. |
| `HeroRing.tsx` | A glowing ring for the hero panel. |
| `HeroSparks.tsx` | Tiny dots that move up behind the text. |
| `LecturerPanel.tsx` | On the right for lecturers: what needs marking. |
| `StudentPanel.tsx` | On the right for students: the weekly goal and the streak. |
| `heroTexts.ts` | The lines and buttons for each role. |
| `useRotating.ts` | Cycles through a few short lines, one every few seconds. |

### widgets

| File | What it does |
|---|---|
| `ActivityWidgets.tsx` | Dashboard card: on which days I studied. |
| `ContinueLearningWidget.tsx` | Dashboard card: the material that I opened last. |
| `Heatmap.tsx` | Coloured squares for 16 weeks. A darker square means more activity on that day. |
| `LecturerKpis.tsx` | Four number tiles for the lecturer. |
| `LiveActivityWidget.tsx` | Dashboard card: what happens on LearnX now. |
| `LiveList.tsx` | The newest events on LearnX. The list slowly rotates so the card feels alive. |
| `ModuleTiles.tsx` | The colour of each module. */ const tone: Record<number, string> = { 1: '#64748b', 2: '#2f54eb', 3: '#0891b2', 4: '#15803d', 5: '#d97706' } |
| `PendingTasksWidget.tsx` | Dashboard card: work that waits for the lecturer. |
| `QuickCreateWidget.tsx` | Dashboard card: buttons to make something new. |
| `SignInsWidget.tsx` | Dashboard card: sign-ins of the last 7 days. |
| `StudentKpis.tsx` | Four number tiles for the student. |
| `TodayWidgets.tsx` | The icon for each kind of plan. */ const kindIcon: Record<TimelineItem['kind'], LucideIcon> = { class: GraduationCap, exam: ClipboardList, ai: Sparkles, task: CircleCheck, } |
| `WeeklyGoalWidget.tsx` | Dashboard card: my goals for this week. |
| `kpiSkeleton.tsx` | Grey boxes while the numbers load. |
