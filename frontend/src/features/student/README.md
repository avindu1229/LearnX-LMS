# Student module

Backend: `backend/LearnX.Api/Modules/Student` (`/api/student/*`, student role only; every query is filtered by the signed-in student's id).

| Page | Status |
|---|---|
| Dashboard (enrolled / available / pending counts, continue learning) | Implemented |
| Available Courses (search, request to join) | Implemented |
| Learning progress, Upcoming assessments, Recent announcements | Coming Soon (placeholders on the dashboard) |
| My Courses, Study Materials, Past Papers, Assessments, AI Learning, Progress Analytics, Notifications | Coming Soon |

A student asks to join a course (status `pending`); the course's teacher approves or rejects it on their Enrolment Requests page.
