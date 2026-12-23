# LearnX design guide (for all module members)

The shared look lives in a few files. Use them instead of writing your own styles.

| What | Where | How to use |
|---|---|---|
| Colours, fonts, shadows | `frontend/src/styles/theme.css` | Use `var(--brand)`, `var(--text-muted)`… never hard-code a colour. |
| Shared CSS classes | `frontend/src/styles/` (`app.css` lists the files) | `card`, `btn btn-primary`, `badge`, `list`, `stats`, `progress`… |
| Building blocks | `frontend/src/components/` | `Card`, `Button`, `StatCard`, `Badge`, `EmptyState`, `Skeleton`, `PageHeader`… |
| Charts | `frontend/src/components/charts/` | `AreaTrend`, `BarCompare`, `Donut`, `ProgressRing`, `Sparkline` |
| Animations | `frontend/src/components/motion/` | `Stagger` / `StaggerItem`, `FadeIn`, `CountUp` |
| Pop-ups & confetti | `frontend/src/lib/notify.ts` | `notify.success('Saved')`, `celebrate()` |
| Icons | `lucide-react` | `import { BookOpen } from 'lucide-react'` – browse at https://lucide.dev/icons |

## Colour rules
- **Blue** (`--brand`) is the brand colour: buttons, links, active items. It says trust.
- **Saffron/amber** (`--accent`) is energy: streaks, badges, competitions, celebrations.
- The **blue→cyan gradient** (`--brand-gradient`) is the LearnX signature: use it only for big brand moments.
- **Violet is ONLY for AI features** (AI tutor, AI-drafted questions). Use `<Card ai>` and `btn btn-ai`.
- Charts get their colours automatically, in a fixed order checked for colour-blind users. Do not pass your own colours.

## Adding things from your module
Edit only your own `frontend/src/modules/<your-module>/index.tsx`. Every module already has its pages,
sidebar links and dashboard cards set up from its guide. Each unfinished page is a `ComingSoon` that lists
the features you must build: replace it with your real page.

```tsx
export const assessmentModule: AppModule = {
  name: 'Assessment',
  number: 3,                                                  // shown as "M3" in the sidebar
  section: { student: 'Exams', lecturer: 'Assessment' },      // sidebar section title per role
  sidebarOrder: { student: 20, lecturer: 20 },                // where the section sits
  routes: [{ path: '/student/exams', element: <MyExamsPage />, roles: ['student'] }],
  nav: [{ label: 'My exams', to: '/student/exams', roles: ['student'], icon: ClipboardList }],
  widgets: [{ id: 'upcoming-exams', roles: ['student'], component: UpcomingExamsWidget, order: 20 }],
}
```

- The sidebar shows one section per module, with its number (M1–M5). Sections fold open and closed.
- `ai: true` on a link shows it in violet with an "AI" tag.
- New pages appear automatically in the Ctrl+K quick search and in the "Your modules" tiles on the dashboard.

## Who owns which pages

| Module | Student | Lecturer | Admin |
|---|---|---|---|
| M1 Users & platform | My profile | My profile, account activity | Users, create lecturer, approvals, security activity |
| M2 Course & AI | My courses, AI tutor, Ask my course, Practice, Flashcards | My courses, topics & materials, AI flashcards | Subjects & courses |
| M3 Assessment | My exams, results, past papers | Question bank, AI questions, exams, marking & results | – |
| M4 Analytics | My performance, study plan, exam readiness, AI assistant | Class analytics, topic heatmap, student insights | – |
| M5 Engagement | Marketplace, cart, payments, achievements, leaderboard, announcements, notifications | Announcements, notifications | Payment verification, engagement, announcements, notifications |

## Dashboard data
Every dashboard card shows **real data**. The shared cards (KPIs, hero panel, today, heatmaps, weekly goal, admin attention,
live activity, sign-ins) read one call per role: `GET /api/dashboard/student|lecturer|admin`
(backend `Modules/Dashboard/DashboardController.cs`, frontend `modules/dashboard/api.ts`). Module cards call their own module's API.
For a lively local demo, `Sql/dev/900_demo_class_activity.sql` adds a small class with results and XP history (only when `SEED_DEMO_DATA=true`).
