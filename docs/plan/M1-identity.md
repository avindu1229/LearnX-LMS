# M1: User & platform management

> "WHO ARE YOU?" — sign-up, sign-in, roles, account status, profiles, admin user management, security history.

**Owner:** M1 member · **Code:** `backend/LearnX.Api/Modules/Identity/`, `frontend/src/modules/identity/` · **Migrations:** `001–009`, `100–199`
**Read first:** `docs/plan/README.md`, `docs/plan/API_CONTRACT.md` (sections 1, 2, 6), `docs/modules/m1-identity.md`.

## 1. Status

M1 is **built and merged**. Every other module depends on it, so the rule for M1 now is: **do not break anything.** No route, field or cookie may change without the team lead.

What exists: student registration (auto student number `001A`), lecturer creation by admin (temporary password, forced change), optional lecturer self-registration with approval, login/logout with server-side sessions, forgot/reset/change password, profile, RBAC, account status checked on every request, admin user search/filter, account activity (own + platform), brute-force protection, same-origin CSRF check, safe errors.

## 2. What M1 owns and does not own

| Owns | Does not own |
|---|---|
| `users`, `student_profiles`, `lecturer_profiles`, `user_sessions`, `password_reset_tokens`, `account_activity` | Courses or enrolment (M2), notifications (M5) |
| Sessions, roles, `User.GetUserId()`, `SessionValidator`, password hashing, auth rate limit | Payment verification permission (M5 reads M1 roles) |
| `IActivityLogger` (security/audit log) | Email templates of other modules |

## 3. Build steps (in order)

### Step 1: Student language preference (needed by M2 and M4) — Phase 1
- [ ] Migration `102_student_language.sql`:
  ```sql
  ALTER TABLE student_profiles
    ADD COLUMN preferred_language varchar(2) NOT NULL DEFAULT 'EN'
    CHECK (preferred_language IN ('EN', 'SI', 'BI'));
  ```
- [ ] `GET /api/profile` returns `preferredLanguage` for students; `PUT /api/profile` accepts it (validate the allow-list).
- [ ] Student sign-up form: optional "Learning language" select (English / සිංහල / Both). `POST /auth/register/student` accepts `preferredLanguage?` (default `EN`).
- [ ] Profile page: the same select. Show it as "Learning language".
- [ ] Add a small public helper for other modules: `IdentityStore.GetPreferredLanguageAsync(int studentId)` (or a 1-line SQL they can copy). Document it in `docs/API.md`.

### Step 2: Notification hooks (after M5 ships `500_notifications_v2.sql`)
- [ ] On password change and password reset: `notifications.NotifyAsync(userId, new NotificationRequest("SECURITY", "Password changed", "…", "/activity", Email: true))`.
- [ ] On suspension / reactivation by admin: `SECURITY` notification.
- [ ] On lecturer approval: `SYSTEM` notification + the existing email.

### Step 3: Active sessions (optional, nice for the viva)
- [ ] `GET /api/profile/sessions` → `{ id, createdAt, lastSeenAt, ipAddress, userAgent, isCurrent }[]` from `user_sessions` (never return the session token).
- [ ] `DELETE /api/profile/sessions/{id}` → revoke one of **my** sessions (check `user_id = me`).
- [ ] Section "Signed-in devices" on `/profile` with a "Sign out" button per row.

### Step 4: Admin dashboard data for other modules
- [ ] `GET /api/admin/stats` add counts the admin dashboard needs: `studentsActive`, `lecturersActive`, `pendingLecturers`, `suspended`, `signInsToday`, `failedSignInsToday`. Keep the existing fields.

### Step 5: Security testing (spec section 6) — record the results
Create `docs/testing/m1-security-results.md` with a table (test, expected, actual, date). Tests:
- [ ] Brute force: 6 wrong passwords → account locked 15 min; 21 requests/min → `429`.
- [ ] Session: sign out → old cookie returns `401`. Suspend a user → their open tab returns `401` on the next request.
- [ ] Password reset token: used twice → second fails; after 30 min → fails; unknown email gives the same answer as a known one.
- [ ] RBAC: student calls `GET /api/admin/users` → `403`; lecturer → `403`.
- [ ] IDOR: `PUT /api/profile` cannot change role, status or email (extra fields ignored).
- [ ] CSRF: POST from another origin (curl with `Origin: https://evil.test`) → `403`.
- [ ] XSS: a name like `<img src=x onerror=alert(1)>` is shown as text everywhere.
- [ ] Temporary password: the lecturer cannot call any other endpoint before changing it (`403 password_change_required`).
- [ ] No passwords or tokens appear in `account_activity` or container logs.

### Step 6: Documentation for the review
- [ ] UML from the real code (spec section 11): use case, class diagram (User, StudentProfile, LecturerProfile, UserSession, PasswordResetToken, AccountActivity), sequence Login, sequence Lecturer approval, activity Registration, activity Account recovery. Save as images in `docs/uml/m1/`.
- [ ] Update `docs/modules/m1-identity.md` "Remaining work".

## 4. Frontend pages (all exist)

| Route | Page |
|---|---|
| `/register`, `/login`, `/forgot-password`, `/reset-password` | auth |
| `/profile` | profile (+ learning language, + sessions) |
| `/activity` | my account activity |
| `/admin/users`, `/admin/users/:id`, `/admin/lecturers/new`, `/admin/lecturers/pending`, `/admin/activity` | admin |

## 5. Edge cases to keep working (spec section 13)

Duplicate email (case-insensitive) → `409`. Pending lecturer tries to sign in → clear message. Deactivated user → cannot sign in. Admin cannot suspend themself. Last admin cannot be deactivated. Changing the password signs out other sessions.

## 6. Demo script (2 minutes)

1. Register a student, pick "Sinhala" as learning language, sign in.
2. Admin creates a lecturer; the lecturer signs in and is forced to change the password.
3. Student calls an admin URL → "You do not have permission".
4. Admin suspends the student → the student's open tab is signed out at once.
5. Show the security activity page (failed sign-ins, status change).

## 7. Instructions for your AI agent

> Module: M1 Identity. Read `docs/plan/README.md`, `docs/plan/API_CONTRACT.md` sections 1, 2, 6 and this file.
> M1 is finished and used by every module. Never change existing routes, cookie names, `UserDto` fields, `SessionValidator` behaviour or the password policy. Only do the unticked steps above, one at a time. New SQL only in a new file numbered 102–199. Keep passwords and tokens out of every log. After each step run `dotnet build -warnaserror`, `npm run lint`, `npm run build`, then stop so I can test.
