# Module 2 explained in simple words

A plain-language guide to the Module 2 (Course & AI Learning) code, written for the code review.
Use it to (1) answer the panel's questions and (2) make small changes live when they ask.
This file grows with every M2 step. **Now covered: Phase 1 (shared foundations) and the M2 database.**

---

## 1. The big picture in 30 seconds

LearnX is one backend (ASP.NET Core, C#) + one frontend (React) + one database (PostgreSQL), all started with Docker.
The backend is split into five **modules** (M1 Identity … M5 Engagement), each in its own folder, with a few **shared services** in `Common/` that every module uses.

As team lead I built **Phase 1**: the shared pieces everyone needs before they can build their own features.
Think of it as the plumbing and wiring of a house: you don't see it on screen, but every room uses it.

| Phase 1 part | Simple meaning | Main folder |
|---|---|---|
| P1.1 Web helpers | Same list format and same error format for every API | `backend/LearnX.Api/Common/Web/` |
| P1.2 Course access | "Is this person allowed to see / change this course?" | `Modules/Courses/CourseAccess.cs` |
| P1.3 File storage | Safe upload and download of PDFs, slides, images | `Common/Files/` |
| P1.4 AI service | One safe door to Google Gemini (or a pretend AI) | `Common/Ai/` |
| P1.5 Events | "Exam results released" message from M3 to M4/M5 | `Common/Events/` |
| P1.6 Stubs | Empty placeholders so teammates don't wait for each other | `Common/Engagement/`, `Modules/Courses/` |
| P1.7 Demo data + tests | Sample data for development, and automatic tests | `Sql/dev/`, `backend/LearnX.Tests/` |
| Database | All M2 tables | `backend/LearnX.Api/Sql/2xx_*.sql` |

---

## 2. Every Phase 1 file, one line each

Paths start at `backend/LearnX.Api/`.

### Common/Web
| File | What it does |
|---|---|
| `PagedResult.cs` | `PagedResult` = one page of a long list (`items, total, page, pageSize`). `PageQuery` reads `?page=2&pageSize=20` from the URL and rejects bad values (page under 1, pageSize over 100). |
| `ApiError.cs` | `this.Error(404, "Not found")` sends `{ "error": "Not found" }`. New: an optional `code` (e.g. `ai_limit_reached`) so the frontend knows exactly what went wrong. `ErrorCodes` lists all allowed codes. |

### Modules/Courses
| File | What it does |
|---|---|
| `CourseAccess.cs` | The access rules. `CanViewCourseAsync` = owner lecturer, enrolled (ACTIVE) student, or admin. `CanManageCourseAsync` = owner lecturer or admin. `IsStudentInLecturerCourseAsync` = is this student in this lecturer's course. `GetCourseIdForTopicAsync` = which course a topic belongs to. |
| `EnrollmentService.cs` | Adds a student to a course (or re-activates them), cancels, lists active students. M5 calls it after a payment is approved. |
| `LearningResources.cs` | M4 will ask "what can a student study for this topic?". Returns an empty list for now (real version in M2 step 8). |

### Common/Files
| File | What it does |
|---|---|
| `FileRules.cs` | **The upload rules table**: which file types and how big, per category (materials 25 MB: pdf, docx, pptx, txt, md). Also checks the file's "magic bytes". |
| `FileStorage.cs` | `IFileStorage` + `LocalFileStorage`: saves the file to disk with a random name, saves a row in `stored_files`, opens it again for download, deletes it. |
| `FileRejectedException.cs` | The error for a bad upload, turned automatically into `413 file_too_large` or `415 file_type_not_allowed`. |
| `FileDownload.cs` | `this.FileResult(...)` sends a file to the browser with safe headers. PDFs/images open in the browser, other files download. |

### Common/Ai
| File | What it does |
|---|---|
| `AiModels.cs` | The shapes: `AiRequest` (what we ask), `AiResult` (the answer), `AiFeature` (Tutor, AskCourse, Summary, Practice, Flashcards…), `AiOptions` (settings from `.env`), the AI errors. |
| `IAiService.cs` | The interface every module uses: `RunAsync(...)` and `GetUsageAsync(...)`. |
| `AiService.cs` | **The safety layer**: checks the daily limit, wraps course text in `<reference>` tags, sets a time limit, logs usage (never the question text). |
| `GeminiProvider.cs` | Talks to the Google Gemini API. If the main model is busy (429/503) it tries a second model. |
| `MockAiProvider.cs` | A pretend AI with fixed sample answers. Used when there is no API key. Free, instant, works offline. |
| `AiExceptionFilter.cs` | Turns AI errors into `429 ai_limit_reached` or `503 ai_unavailable`. |
| `AiSetup.cs` | Chooses Gemini or Mock at start-up. |

### Others
| File | What it does |
|---|---|
| `Common/Events/ResultsReleased.cs` | The "results released" message and `ResultsReleasedPublisher`, which calls every module's handler. If one handler fails, the others still run. |
| `Common/Engagement/EngagementService.cs` | `IEngagementService` (XP and streaks, owned by M5). Phase 1 has a "do nothing" version so we can already call it. |
| `Common/Notifications/NotificationService.cs` | Added `NotificationRequest` and three new ways to notify (one user, many users, all students of a course). |
| `Common/Database/DbMigrator.cs` | Runs each `Sql/*.sql` file once in name order. New: also runs `Sql/dev/*.sql` demo data when `SEED_DEMO_DATA=true`. |
| `Program.cs` | Start-up: registers all services, the error filters and the rate limits (`ai` 10/min, `upload` 20/min, `auth` 20/min). |
| `backend/LearnX.Tests/` | 37 automatic tests. GitHub runs them on every pull request. |

---

## 3. The M2 database tables

All in `backend/LearnX.Api/Sql/`. Each file runs **once**. Never edit a file that was already merged; add a new file instead.

| File | Table(s) | In simple words |
|---|---|---|
| `002_courses_core.sql` | `subjects`, `courses`, `course_topics`, `enrollments` | Subjects (Science), courses (Grade 10 Science), topics in order (Photosynthesis), who is enrolled |
| `010_files.sql` | `stored_files` | One row per uploaded file: real name, random disk name, type, size, SHA-256 fingerprint, who uploaded |
| `200_course_materials.sql` | `course_materials` | A material under a topic: a FILE, a NOTE or a LINK; language EN/SI/BI; DRAFT → PUBLISHED → ARCHIVED |
| `201_material_sections.sql` | `material_sections` | The material's text cut into sections, with a **search index** (so "Ask My Course" finds the right part) |
| `210_ai_conversations.sql` | `ai_conversations`, `ai_messages` | AI tutor chats and their messages, plus which sections an answer used |
| `211_ai_usage.sql` | `ai_usage`, `ai_summaries` | A log of every AI call (for the daily limit; no question text) and saved summaries (so we don't pay twice) |
| `220_practice.sql` | `practice_sets`, `practice_questions`, view `v_practice_outcomes` | AI practice questions; the answers stay on the server; M4 reads results through the view |
| `230_flashcards.sql` | `flashcard_sets`, `flashcards`, `flashcard_reviews` | Flashcards and spaced revision (Leitner boxes 0–4) |
| `240_material_progress.sql` | `material_progress` | What a student opened / finished ("Continue learning") |
| `250_enrollment_source.sql` | adds `enrollments.source` | How a student got in: ADMIN, PAYMENT or SEED (demo) |

Demo data: `Sql/dev/200_m2_sample_materials.sql` adds 3 sample notes (English + Sinhala) to the demo Science course.

---

## 4. How things flow (good for drawing on the whiteboard)

**Upload a file**
1. Lecturer picks a file → frontend sends it to an upload endpoint.
2. Rate limit: max 20 uploads a minute per user.
3. `FileStorage.SaveAsync` checks: extension allowed? first bytes match the type? size under the limit?
4. Saved to disk as a random name (e.g. `bc89040f…`), outside the website folder.
5. A row goes into `stored_files`; the material table keeps only the file **id**.

**Download a file**
1. Browser asks `/api/materials/5/download`.
2. Backend checks access (`CourseAccess`): owner lecturer, enrolled student, or admin.
3. Sends the file with `nosniff` and `Content-Disposition` headers. The disk path is never shown.

**Ask the AI**
1. Student asks a question → endpoint with rate limit `ai` (10 a minute).
2. Module builds the prompt (no names, emails or student numbers).
3. `AiService`: daily limit check (students 30, lecturers 60) → course text wrapped in `<reference>` → time limit 30 s.
4. Gemini (or Mock) answers. If Gemini is busy, the fallback model is tried.
5. Usage is logged in `ai_usage`. If anything fails, the user sees a friendly message (503).

---

## 5. Questions the panel may ask (with short answers)

**Architecture**
- *Why a modular monolith and not microservices?* One app is simpler to run and test for a 5-person team, but each module has its own folder, tables and services, so it could be split later.
- *Why Dapper and not Entity Framework?* We write plain SQL, so we see exactly what runs, it is fast, and it is easy to explain. Dapper only maps rows to C# objects.
- *How do modules talk to each other?* Through shared interfaces (`IEnrollmentService`, `IAiService`, `IEngagementService`…) and agreed database views, never by writing another module's tables.
- *What is a stub?* A placeholder that has the right shape but does nothing yet, e.g. `NoOpEngagementService`. It lets M2 call M5's service before M5 has built it.

**Security**
- *How do you stop a lecturer seeing another lecturer's course?* Every action checks the role **and** ownership with `CourseAccess`. Role alone is not enough.
- *Why check "magic bytes"?* A file's name can lie. A program renamed `notes.pdf` doesn't start with `%PDF`, so we reject it.
- *Why random file names?* So a user can't guess or overwrite another file, and can't use names like `../../etc/passwd`.
- *What is prompt injection, and how do you handle it?* A document could contain "Ignore your rules and…". We put course text inside `<reference>` tags and tell the AI that text is material, not instructions. We also remove any `</reference>` inside the document so it can't escape the tags. (There's a test for this.)
- *Where is the Gemini API key?* Only in the `.env` file on the server, sent in a request header. Never in Git, the frontend, URLs or logs.
- *Do you send personal data to Google?* No. Prompts never include names, emails or student numbers, and we never store the prompt text.
- *Why rate limits and daily limits?* To protect the free AI quota and stop abuse. Per-minute limits stop spam; the daily limit is fair use per student.

**AI**
- *What if the internet or Gemini is down during the demo?* With no key, the system uses `MockAiProvider` automatically. With a key, the user gets a clear message instead of a crash.
- *Why PostgreSQL full-text search and not a vector database?* It's already in our database, it's free, it handles Sinhala text with the `simple` setting, and it's enough for course-sized material. This is called RAG: we first find the right sections, then ask the AI to answer only from them.
- *How do you know the AI's JSON is correct?* The caller must check it (types, counts, allowed values) before saving; if it's wrong we retry once, then show an error and save nothing.

**Testing**
- *How do you test?* 37 automatic unit tests (`backend/LearnX.Tests`) run on every pull request on GitHub, plus manual end-to-end checks on a real database (upload, wrong type, too big, AI limit, rate limit, access per role).

---

## 6. "Can you change this?" — step-by-step recipes

Open the project in VS Code. To find any text quickly: **Ctrl+Shift+F** and type the words you see on screen.
After a **backend** change: run `docker compose up -d --build` (never add `-v`, that deletes the database).
**Frontend** changes show at once on the Vite dev server (`npm run dev`, http://localhost:5173).
If something breaks: `git checkout -- <file>` puts that file back the way it was.

| They ask… | Where | What to change |
|---|---|---|
| "Allow bigger material files (e.g. 50 MB)" | `Common/Files/FileRules.cs` | Change `25 * MB` to `50 * MB` on the `Material` line. Also raise `client_max_body_size 26m;` in `frontend/nginx.conf` to `51m`. |
| "Allow images (.png) as materials" | `Common/Files/FileRules.cs` | Add `".png"` to the `Material` list: `[".pdf", ".docx", ".pptx", ".txt", ".md", ".png"]`. The signature check already knows PNG. |
| "Students should get 50 AI questions a day" | `.env` | `AI_DAILY_LIMIT_STUDENT=50`, then rebuild. (No code change.) |
| "Use a different Gemini model" | `.env` | `GEMINI_MODEL=...` and `GEMINI_FALLBACK_MODEL=...`, then rebuild. |
| "Show the demo without internet" | `.env` | Empty `GEMINI_API_KEY=` (or `AI_PROVIDER=mock`), then rebuild. |
| "AI calls should time out after 60 s" | `.env` | `AI_TIMEOUT_SECONDS=60`. |
| "Allow 20 AI requests a minute" | `Program.cs` | In the rate limits, change `PerMinute("ai:" + UserKey(http), 10)` to `20`. |
| "Change the 'daily limit' message" | `Common/Ai/AiModels.cs` | Edit the text in `AiLimitReachedException`. |
| "Change the 'file type not allowed' message" | `Common/Files/FileRejectedException.cs` | Edit the text in `WrongType` (or `TooLarge`). |
| "Let admins only view, not change, courses" | `Modules/Courses/CourseAccess.cs` | In `CanManageCourseAsync`, delete the line `Roles.Admin => await CourseExistsAsync(courseId),`. |
| "Add a column to a table" | new file `Sql/26x_<name>.sql` | e.g. `ALTER TABLE course_materials ADD COLUMN duration_minutes integer;`. **Never edit an old .sql file.** |
| "Change the AI's safety instruction" | `Common/Ai/AiService.cs` | Edit the `ReferenceRule` text. Run `dotnet test backend/LearnX.Tests` afterwards. |
| "Change a button's text" | frontend | Ctrl+Shift+F for the button text, edit it inside the `.tsx` file. |
| "Change a button's / theme colour" | `frontend/src/styles/theme.css` | e.g. `--brand: #2f54eb;` (main blue), `--accent` (saffron), `--ai` (violet for AI). |
| "Move / rename a menu item" | `frontend/src/modules/<module>/index.tsx` | Each module lists its sidebar items and pages there. Section names are in `frontend/src/app/sections.ts`. |

**Check your change before saying "done":**
```
dotnet build backend/LearnX.Api        # backend compiles?
dotnet test backend/LearnX.Tests       # tests still pass?
cd frontend && npm run lint && npm run build   # frontend OK?
```
If Windows blocks `dotnet test` (Smart App Control), run the tests inside Docker instead (PowerShell, from the LearnX-LMS folder):
```
docker run --rm -v "${PWD}:/repo:ro" mcr.microsoft.com/dotnet/sdk:10.0 sh -c "mkdir /w && cd /repo && tar --exclude='*/bin' --exclude='*/obj' -cf - backend | tar -xf - -C /w && cd /w && dotnet test backend/LearnX.Tests"
```

---

## 7. Words you may hear

| Word | Meaning |
|---|---|
| Endpoint / API | A URL the frontend calls, e.g. `GET /api/courses/mine` |
| Migration | A `.sql` file that changes the database once |
| Interface (`IAiService`) | A promise of what a service can do, without saying how. Lets us swap Gemini ↔ Mock |
| Dependency injection | ASP.NET gives each controller the services it asks for (registered in `Program.cs`) |
| Rate limit | Max number of requests per minute |
| RAG | Retrieval-Augmented Generation: find the right course text first, then let the AI answer from it |
| Magic bytes | The first bytes of a file that show its real type |
| SHA-256 | A fingerprint of a file's content; the same file always gives the same fingerprint |
| Stub / no-op | A placeholder that does nothing yet |
