# M1: User & Platform Management (team lead)

**Status: implemented.** This file documents what exists, so other members know what they can rely on.

## Features

| Spec section | Feature | Where |
|---|---|---|
| 4.1 | Student registration (institution; student number auto-generated as 001A, 002A…); duplicate email check | `AuthController.RegisterStudent`, `/register` |
| 4.2 | Lecturer accounts: a lecturer **applies** at `/register/lecturer` and an admin approves or rejects with a reason (sent by email), or an admin **creates** the account with a temporary password. Turn applications off with `LECTURER_SELF_REGISTRATION=false`. The **super admin** creates other admins | `AdminController.CreateLecturer`, `/admin/lecturers/new`, `/admin/lecturers/pending` |
| 4.3 | Login and logout. The status is checked at login; failed logins are recorded; a server-side session is revoked at logout | `AuthController.Login/Logout` |
| 4.4 | Forgot / reset password: random 256-bit token, only its SHA-256 hash stored, 30-minute expiry, single use, no account enumeration | `/forgot-password`, `/reset-password` |
| 4.5 | Change password; other sessions are signed out | `/change-password` |
| 4.6 | Profile: users edit only the allowed fields; role, status and email are not editable | `ProfileController`, `/profile` |
| 4.7 | RBAC: roles `student`, `lecturer`, `admin`, checked on the backend; every endpoint requires sign-in by default | `[Authorize(Roles = …)]`, fallback policy in `Program.cs` |
| 4.8 | Account status: ACTIVE ↔ SUSPENDED → DEACTIVATED → ACTIVE, with invalid changes rejected. **Checked on every request**, so suspending a user ends their session at once | `SessionValidator`, `AdminController.ChangeStatus` |
| 4.9 | Admin user management: search by name, email or ID number; filter by role and status | `/admin/users` |
| 4.10 | Account Activity: users see their own; the admin sees everything, with filters | `/activity`, `/admin/activity` |

## Security (spec section 5)

| Requirement | Implementation |
|---|---|
| Password hashing | bcrypt, work factor 12 |
| Session | HttpOnly, SameSite=Strict cookie holding a session id that is checked against `user_sessions` on every request; 8-hour lifetime |
| Brute force | 20 requests a minute per IP on auth endpoints, nginx limit, and a 15-minute lock after 5 wrong passwords |
| CSRF | Same-origin check on every POST, PUT, PATCH and DELETE, plus SameSite=Strict |
| XSS / CSP | React escapes output; nginx sends Content-Security-Policy and X-Frame-Options |
| Safe errors | A generic error message; no stack traces |
| Secrets | In `.env`, which is not committed |
| Logs | Activity records never contain passwords or tokens |

## Tables

`users`, `student_profiles`, `lecturer_profiles`, `user_sessions`, `password_reset_tokens`, `account_activity` (`Sql/001_identity.sql`).

## Remaining work

- [ ] Apply the Figma design: `styles/theme.css` first, then the pages.
- [ ] Draw the UML diagrams in spec section 11 from the real code.
- [ ] Run the security testing checklist in spec section 6 on the final build and record the results.
- [ ] Optional: let a user see and sign out their active sessions (the `user_sessions` table already exists).
- [ ] For a future mobile app: add token (bearer) sign-in that reuses `user_sessions`.

## Demo script (spec section 16)

1. Register a student and sign in.
2. As admin, create a lecturer. Sign in as the lecturer; the lecturer dashboard opens, with a reminder to change the temporary password.
3. As the student, try `GET /api/admin/users`; it returns 403.
4. As admin, suspend the student. The student's open session stops working immediately.
5. Change a password, then show the event in Account Activity.
6. Show the admin's Security activity page: failed logins, status changes.
