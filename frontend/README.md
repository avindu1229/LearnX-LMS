# LearnX frontend

React 19 + TypeScript + Vite. No router or UI library: a tiny router lives in `src/shared/router.ts`.

```
src/
  app/        App.tsx (routing + role guards), Shell.tsx (sidebar/top bar), modules.ts (role registry), AuthContext
  shared/     http.ts (API calls), useAsync.ts, router.ts, types.ts, components/ (GlassCard, ComingSoon, DataTable, ...)
  styles/     theme.css  <- the Liquid Glass theme: change the tokens at the top to restyle everything
  features/   one folder per area, owned by one person at a time
    auth/       sign in and sign up
    landing/    public home page
    admin/      admin module (index.ts = sidebar entries, pages next to it)
    teacher/    teacher module
    student/    student module
```

## How a module works

`features/<role>/index.ts` lists the sidebar entries for that role:

```ts
{ slug: 'assessments', label: 'Assessments', description: 'Quizzes and tests.' }              // no page => Coming Soon page
{ slug: 'assessments', label: 'Assessments', page: AssessmentsPage }                         // with a page => real page
```

The app builds the URL `/<role>/<slug>`, shows the entry in the sidebar ("Soon" tag when there is no page) and renders
the reusable Coming Soon page automatically. To build a feature: create your page component in the role's folder, call
your API through `shared/http.ts`, and add `page:` to your entry. You normally touch only your own folder.

## Rules

- Hiding a menu item is **not** security. The backend enforces roles; the frontend only guides.
- Use the shared components (`GlassCard`, `StatCard`, `DataTable`, `Async`, ...) so pages look consistent.
- Do not hard-code sample data for a working feature. Load it from the API.

## Commands

`npm ci`, `npm run dev` (proxies `/api` to http://localhost:5296), `npm run build`, `npm run lint`.
