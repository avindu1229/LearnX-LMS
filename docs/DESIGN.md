# LearnX design guide (for all module members)

The shared look lives in a few files. Use them instead of writing your own styles.

| What | Where | How to use |
|---|---|---|
| Colours, fonts, shadows | `frontend/src/styles/theme.css` | Use `var(--brand)`, `var(--text-muted)`… never hard-code a colour. |
| Shared CSS classes | `frontend/src/styles/app.css` | `card`, `btn btn-primary`, `badge`, `list`, `stats`, `progress`… |
| Building blocks | `frontend/src/components/ui.tsx` | `Card`, `Button`, `StatCard`, `Badge`, `EmptyState`, `Skeleton`, `PageHeader`… |
| Charts | `frontend/src/components/charts.tsx` | `AreaTrend`, `BarCompare`, `Donut`, `ProgressRing`, `Sparkline` |
| Animations | `frontend/src/components/motion.tsx` | `Stagger` / `StaggerItem`, `FadeIn`, `CountUp` |
| Pop-ups & confetti | `frontend/src/lib/notify.ts` | `notify.success('Saved')`, `celebrate()` |
| Icons | `lucide-react` | `import { BookOpen } from 'lucide-react'` – browse at https://lucide.dev/icons |

## Colour rules
- **Blue** (`--brand`) is the brand colour: buttons, links, active items. It says trust.
- **Saffron/amber** (`--accent`) is energy: streaks, badges, competitions, celebrations.
- The **blue→cyan gradient** (`--brand-gradient`) is the LearnX signature: use it only for big brand moments.
- **Violet is ONLY for AI features** (AI tutor, AI-drafted questions). Use `<Card ai>` and `btn btn-ai`.
- Charts get their colours automatically, in a fixed order checked for colour-blind users. Do not pass your own colours.

## Adding things from your module
Edit only your own `frontend/src/modules/<your-module>/index.tsx`:

```tsx
nav: [
  { label: 'Exams', to: '/student/exams', roles: ['student'], icon: ClipboardList, group: 'Learning' },
],
widgets: [
  { id: 'upcoming-exams', roles: ['student'], component: UpcomingExamsWidget, order: 20 },
],
```

- `group` picks the sidebar section: `Overview`, `Learning`, `Teaching`, `Manage`, `Account`.
- `ai: true` shows the link in violet with an "AI" tag.
- New pages appear in the Ctrl+K quick search automatically.

## Sample data
Some dashboard cards show **example numbers** (they carry a "Sample" tag) until the owning module has a real API.
They live in `frontend/src/components/sampleData.ts`. When your API is ready, swap the sample for `useApi(...)`
and delete the sample from that file. Faded "Coming soon" cards come from `placeholderWidget(...)` in your module's `index.tsx`.
