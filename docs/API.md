# API reference

> **The full agreed API for all five modules is [`docs/plan/API_CONTRACT.md`](plan/API_CONTRACT.md).** It wins wherever it differs from this page. This page lists only the endpoints that are already built.

All endpoints are under `/api`. Swagger lists them all at http://localhost:5296/swagger.

**Conventions**
- **Authentication:** the session cookie `learnx_session` is set by `POST /api/auth/login`. Browsers send it automatically.
- **Errors:** always `{ "error": "Message for the user" }`, sometimes with a `code` such as `ai_limit_reached` (contract §1.5). Validation errors also include `errors: { field: [messages] }`.
- **Status codes:**

  | Code | Meaning |
  |---|---|
  | `400` | Invalid input |
  | `401` | Not signed in, or the session has ended |
  | `403` | Not allowed, or a temporary password must be changed first (`code: "password_change_required"`) |
  | `404` | Not found |
  | `409` | Conflict, for example a duplicate or an invalid status change |
  | `413` / `415` | Uploaded file too big / file type not allowed |
  | `429` | Too many attempts, or the daily AI limit is used up |
  | `503` | The AI is not available |

## M1: Authentication (`/api/auth`)

| Method & path | Who | Body | Result |
|---|---|---|---|
| `GET /auth/config` | anyone | – | `{ lecturerSelfRegistration }` |
| `POST /auth/register/student` | anyone | `fullName, email, phone, institution?, password` | 201, returns `{ message, studentNumber }` (number is auto-generated, e.g. `001A`) |
| `POST /auth/register/lecturer` | anyone (only if enabled) | `fullName, email, phone, department, workplace?, qualificationLevel, qualification, yearsExperience, aboutTeaching, profileLink?, password` | 201, account PENDING. The lecturer ID is auto-generated, e.g. `LEC-0001` |
| `POST /auth/login` | anyone | `email, password` | `UserDto` and the session cookie |
| `POST /auth/logout` | signed in | – | 204; the session is revoked |
| `GET /auth/me` | signed in | – | `UserDto { id, fullName, email, role, status, mustChangePassword, hasTemporaryPassword, isSuperAdmin }` |
| `POST /auth/change-password` | signed in | `currentPassword, newPassword` | 204; other sessions are revoked |
| `POST /auth/forgot-password` | anyone | `email` | 200 (always the same answer) |
| `POST /auth/reset-password` | anyone | `token, newPassword` | 200; all sessions are revoked |

## M1: Profile (`/api/profile`)

| Method & path | Who | Notes |
|---|---|---|
| `GET /profile` | signed in | Own profile, with student or lecturer fields |
| `PUT /profile` | signed in | `fullName, phone?`; plus `institution` (student) or `department, qualification` (lecturer) |
| `GET /profile/activity?page=` | signed in | Own Account Activity, paged |

## M1: Admin (`/api/admin`, admin only)

| Method & path | Notes |
|---|---|
| `GET /admin/stats` | Counts for the dashboard |
| `GET /admin/users?search=&role=&status=&page=&pageSize=` | Search and filter users |
| `GET /admin/users/{id}` | `{ profile, recentActivity }` |
| `POST /admin/lecturers` | `fullName, email, phone, department, qualification?, temporaryPassword`. Creates an ACTIVE lecturer who can sign in at once with this password |
| `GET /admin/lecturers/pending` | Self-registered lecturers waiting for approval |
| `POST /admin/lecturers/{id}/approve` · `/reject` | `{ reason? }`. A reason is required to reject. The lecturer gets an email with the answer |
| `POST /admin/lecturers/{id}/temporary-password` | `{ temporaryPassword }`. For a lecturer who cannot sign in. Removes the lock, signs out all devices. The lecturer can sign in with it at once. 409 if the account is not ACTIVE |
| `POST /admin/admins` | Super admin only. `fullName, email, temporaryPassword`. Creates an admin who must change the password |
| `POST /admin/users/{id}/status` | `{ status: ACTIVE\|SUSPENDED\|DEACTIVATED, reason? }`. Invalid changes return 409. Only a super admin may change an admin account |
| `GET /admin/activity?userId=&type=&page=` | Security activity for the whole platform |

## M2 starter

| Method & path | Who | Notes |
|---|---|---|
| `GET /courses/mine` | student, lecturer | A student's ACTIVE enrolments, or a lecturer's own courses |
| `GET /me/courses/progress` | student | `{ courseId, materialCount, doneCount }[]` for the course cards |
| `GET /courses/{id}/path` | student | The learning path: progress and three stars for each topic |
| `GET /admin/courses/overview` | admin | Course numbers, and published courses that need a look |
| `GET /admin/lecturer-options` | admin | Active lecturers, to choose one for a new course |
| `POST /admin/courses` | admin | `{ subjectId, lecturerId, grade?, classes: ["MAIN"] }`. Assigns the lecturer, who gets a notification. Starts as a draft |
| `PUT /admin/courses/{id}`, `DELETE /admin/courses/{id}` | admin | Change the details. Delete only while there are no topics, students or prices (409) |
| `GET /courses/{id}/packages` | everyone in the course | The classes, with the number of months, tutes, papers and recordings |
| `POST /courses/{id}/class-requests` | owner | `{ name }`. The lecturer asks for a class, every admin gets a message |
| `POST /courses/{id}/packages`, `PUT /packages/{id}` | admin | `{ kind: MAIN\|REVISION\|PAPER\|OTHER, name }`. Same name twice: 409 |
| `DELETE /packages/{id}` | admin | 409 when it has topics or students |
| `GET /packages/{id}` | in the course, or any student when it is published | One class with its course and all months |
| `GET /packages/{id}/months/{period}` | the same | The lessons of one month. A closed month shows only titles, topics and dates |
| `GET /courses/{id}/open-lessons` | everyone in the course | The lessons without a month, in the same shape |
| `POST /packages/{id}/months` | owner | `{ period: "2026-12", title? }`. The same month twice: 409 |
| `PUT /months/{id}`, `DELETE /months/{id}` | owner | `{ title? }`. Delete only an empty month (409) |
| `GET /courses/{id}/live-classes` | everyone in the course | The next classes. No `joinLink` when the month is closed |
| `GET /me/live-classes` | student | The next classes I can join, at most 5 |
| `POST /courses/{id}/live-classes`, `PUT /live-classes/{id}`, `DELETE /live-classes/{id}` | owner | `{ title, startsAt, minutes, joinLink, packageId? }` |
| `POST /admin/month-access` | admin | `{ studentId, packageId, period: "2026-12" }`. Opens the month for ever |
| `POST /admin/courses/{id}/hide` | admin | `{ reason }`. Closes a published course for students. The lecturer is told and cannot publish it |
| `POST /admin/courses/{id}/show` | admin | Opens a hidden course again |

A student can open a topic when they have the whole course, or its month, or when it has no month. See
[the course model](plan/M2-course-model.md).

Only an admin creates courses, assigns lecturers and adds classes. Only the lecturer changes the topics, materials,
live classes and prices inside. The other one gets 403.

## M5 starter

| Method & path | Who | Notes |
|---|---|---|
| `GET /notifications` | signed in | `{ items, unread }` |
| `POST /notifications/{id}/read` | signed in | Own notifications only |
| `POST /notifications/read-all` | signed in | |

*Add your module's endpoints below as you build them.*
