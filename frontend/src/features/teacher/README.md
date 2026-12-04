# Teacher module

Backend: `backend/LearnX.Api/Modules/Teacher` (`/api/teacher/*`, teacher role only; every query is filtered by the signed-in teacher's id).

| Page | Status |
|---|---|
| Dashboard (counts, course overview, recent activity) | Implemented |
| My Courses, My Students (read-only) | Implemented |
| Enrolment Requests (approve / reject) | Implemented |
| Uploaded materials count, Student progress overview | Coming Soon (shown as placeholders on the dashboard) |
| Course Management, Study Materials, Past Papers, Assessments, Student Analytics, Communication | Coming Soon |

Teachers cannot create courses yet; courses are assigned in the database (demo data does this for you).
