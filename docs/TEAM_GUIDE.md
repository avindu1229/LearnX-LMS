# Team guide: how we build LearnX

Read this before your first commit. It explains how the project is organised, how to add your module, and the security rules everyone must follow.

---

## 1. The golden rules

1. **One login system.** Module 1 owns authentication. Never build another login, never store passwords anywhere else, never create your own tokens.
2. **The user id always comes from the session**, never from the request:
   ```csharp
   var me = User.GetUserId();      // ✅
   public IActionResult Get(int studentId)   // ❌ for "my" data, anyone could change the id
   ```
3. **Every endpoint checks the role AND ownership.** A role check alone is not enough. A lecturer may edit only *their* course; a student may see only *their* results:
   ```csharp
   [Authorize(Roles = Roles.Lecturer)]
   ...
   if (!await access.IsCourseLecturerAsync(courseId, User.GetUserId())) return Forbid();
   ```
4. **Hiding a button is not security.** The frontend hides things only to keep the screens tidy. The backend must reject the request anyway.
5. **Validate on the backend.** Use `[Required]`, `[StringLength]` and `[Range]` on request records; `[ApiController]` rejects bad input automatically.
6. **No secrets in code or Git.** API keys and passwords go in `.env` (not committed), read with `config["MY_KEY"]`. AI calls happen **only on the backend**.
7. **Never log secrets.** No passwords, tokens or API keys in `IActivityLogger`, `ILogger` or `console.log`.
8. **Use SQL parameters.** Write `WHERE id = @id` with `new { id }`, never `$"WHERE id = {id}"` with user input.
9. **Edit only your own module's folders.** For shared files (`Program.cs`, `Common/`, `002_courses_core.sql`, `app/`), ask the team lead first.

---

## 2. Git workflow

```
main     ← stable, demo-ready. Only the team lead merges here.
dev      ← integration branch. Every feature goes here through a Pull Request.
feature/m2-course-crud, feature/m3-question-bank, …   ← your work
```

```bash
git checkout dev && git pull
git checkout -b feature/m3-question-bank
# …work, commit small and often…
git add -A && git commit -m "M3: add question bank CRUD API"
git push -u origin feature/m3-question-bank
# open a Pull Request into dev on GitHub
```

- Pull from `dev` **every morning** (`git checkout dev && git pull`, then `git merge dev` into your branch) to keep conflicts small.
- **Small Pull Requests, at least one per day.** A 3,000-line PR on the last day will not get merged.
- Before opening a PR, run both builds:
  ```bash
  cd backend/LearnX.Api && dotnet build
  cd frontend && npm run build && npm run lint
  ```
- Delete your branch after it is merged.

---

## 3. Backend: adding your module

### 3.1 Database tables: add a migration file

Add a **new** file in `backend/LearnX.Api/Sql/`. Each module has its own number range, so names never clash:

| Module | Numbers | Example |
|---|---|---|
| M1 | 001–009, 100–199 | `101_identity_extra.sql` |
| M2 | 002, 200–299 | `200_course_materials.sql` |
| M3 | 300–399 | `300_question_bank.sql` |
| M4 | 400–499 | `400_topic_analytics.sql` |
| M5 | 003, 500–599 | `500_announcements.sql` |

- Files run once, in name order, when the backend starts. Run history is kept in the `schema_migrations` table.
- **Never edit a file after it is merged to `dev`.** Teammates' databases have already run it. To change a table, add a new file with `ALTER TABLE …`.
- While developing, if you broke your own local database: `docker compose down -v` (this deletes local data) and start again.
- Link to users with `integer REFERENCES users (id)`. Link to courses and topics with `REFERENCES courses (id)` and `REFERENCES course_topics (id)`.

### 3.2 An endpoint

Create `Modules/<YourModule>/<Thing>Controller.cs`. Copy the pattern from `Modules/Courses/CoursesController.cs` or `Modules/Engagement/NotificationsController.cs`:

```csharp
[ApiController]
[Route("api/questions")]
[Authorize(Roles = Roles.Lecturer)]
public sealed class QuestionsController(NpgsqlDataSource db, CourseAccess access) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] int courseId)
    {
        if (!await access.IsCourseLecturerAsync(courseId, User.GetUserId())) return Forbid();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<QuestionRow>(
            "SELECT id, question_text, difficulty FROM questions WHERE course_id = @courseId", new { courseId });
        return Ok(rows);
    }
}
```

- Request bodies are `record`s with validation attributes, for example `Modules/Identity/IdentityModels.cs`.
- Error responses: `return this.Error(409, "Message for the user.");`. The frontend shows the message.
- Rows: classes with `{ get; init; }` properties. `snake_case` columns map to `PascalCase` properties automatically.
- If a store or service grows big, move the SQL into a `<Module>Store.cs` class (see `IdentityStore.cs`) and register it in `Program.cs` under "Module services".
- **Secure by default:** an endpoint without `[Authorize]` still requires a signed-in user. Use `[AllowAnonymous]` only for genuinely public endpoints, and only after asking the team lead.

### 3.3 Shared services you can inject

| Service | Use it to |
|---|---|
| `User.GetUserId()`, `User.GetRole()` | Find out who is calling |
| `CourseAccess` | `IsCourseLecturerAsync(courseId, userId)`, `IsEnrolledAsync(courseId, userId)` |
| `INotificationService` | `NotifyAsync(userId, "Title", "Message", "/link")`: in-app notification |
| `IActivityLogger` | Record important security and audit events |
| `IEmailSender` | Send an email (caught by Mailpit in development) |
| `NpgsqlDataSource` | Open a database connection |

### 3.4 Calling the AI (M2, M3, M4)

- Keep the key in `.env` as `AI_API_KEY`; never put it in the frontend.
- Create **one** `Common/Ai/AiService.cs`, shared by everyone; agree with the team who writes it on Day 3.
- Send the minimum data: no names or emails.
- Validate the AI's answer before saving it. AI output is always a **DRAFT** until a lecturer approves it.

---

## 4. Frontend: adding your module

Everything for your module lives in `frontend/src/modules/<your-module>/`. You register pages, sidebar links and dashboard cards in **your module's `index.tsx`**; you do not need to edit the router or the layout.

```tsx
// modules/assessment/index.tsx
export const assessmentModule: AppModule = {
  name: 'Assessment',
  routes: [
    { path: '/lecturer/questions', element: <QuestionBankPage />, roles: ['lecturer'] },
  ],
  nav: [
    { label: 'Question bank', to: '/lecturer/questions', roles: ['lecturer'], icon: '❓' },
  ],
  widgets: [
    { id: 'upcoming-exams', roles: ['student'], component: UpcomingExamsWidget, order: 20 },
  ],
}
```

- **Calling the API:** put calls in `modules/<module>/api.ts` (see `modules/identity/api.ts`), then use `api.get` / `api.post`. Never use `fetch` directly.
- **Loading data in a page:**
  ```tsx
  const state = useApi(() => assessmentApi.questions(courseId), [courseId])
  return <Loader state={state}>{(questions) => <QuestionTable items={questions} />}</Loader>
  ```
- **Forms:** use `TextField`, `SelectField`, `TextArea`, `Button` and `Alert` from `components/ui.tsx`. Show errors with `errorMessage(err)`.
- **Who is signed in:** `const user = useCurrentUser()` gives you `user.role`, `user.fullName` and so on.
- **Styling:** use the existing classes (`card`, `form`, `form-row`, `table-wrap`, `toolbar`, `list`, `stats`) and the CSS variables in `styles/theme.css`. Do not hard-code colours.
- Replace the `ComingSoon` and `placeholderWidget` entries in your module with real pages as you build them.

---

## 5. How modules connect (integration contracts)

| From → To | How |
|---|---|
| M1 → everyone | Session cookie, `User.GetUserId()`, roles, account status (checked on every request) |
| M2 → M3, M4, M5 | Tables `subjects`, `courses`, `course_topics`, `enrollments`, plus `CourseAccess` |
| M5 → M2 | When a payment is approved, M5 sets `enrollments.status = 'ACTIVE'` (it starts as `PENDING_PAYMENT`) |
| M3 → M4 | M4 reads only **released** results and answers, by topic. M4 never changes marks |
| M3 → M5, M4 → M5 | Call `INotificationService.NotifyAsync(...)` (exam scheduled, result released, recommendation) |
| AI | Backend only, through one shared `AiService` |

If you need a change to a shared table such as `courses`, post it in the group chat first. Then **one** person adds the `ALTER TABLE` migration.

---

## 6. Pull Request checklist

- [ ] `dotnet build` and `npm run build && npm run lint` pass.
- [ ] Every new endpoint has `[Authorize(Roles = …)]` and an ownership check where needed.
- [ ] The user id comes from `User.GetUserId()`, not from the request.
- [ ] Inputs are validated (`[Required]`, `[StringLength]`, `[Range]`).
- [ ] SQL uses `@parameters`.
- [ ] No secrets, passwords or API keys are in code or logs.
- [ ] New tables are in a **new** numbered migration file.
- [ ] Tested as each role that should, and should not, have access.
