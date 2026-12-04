# Admin module

Backend: `backend/LearnX.Api/Modules/Admin` (`/api/admin/*`, admin role only).

| Page | Status |
|---|---|
| Dashboard (stats, revenue chart, activity, user overview) | Implemented |
| Students, Teachers (read-only lists) | Implemented |
| Teacher Approvals (approve / reject) | Implemented |
| User Management, Course Management, Financial Management, Reports & Analytics, Platform Settings | Coming Soon (nav entries in `index.ts` have no `page` yet) |

To build one of the Coming Soon modules: add a page component here, add the endpoints in `Modules/Admin`, then set `page:` in `index.ts`.
