# Backend modules

One folder per feature area. Each module owns its controllers, request/response types and SQL.
Modules must not call each other's repositories. If two modules need the same data, query it in your own repository.

| Module | Route prefix | Who may call it | Status |
|---|---|---|---|
| `Auth` | `/api/auth` | public (register, login, logout), signed-in (me) | Implemented |
| `Admin` | `/api/admin`, `/api/users` | admin only | Implemented: stats, user lists, teacher approvals, create admin/teacher |
| `Teacher` | `/api/teacher` | teacher only | Implemented: dashboard, courses, students, enrolment requests |
| `Student` | `/api/student` | student only | Implemented: dashboard, available courses, request enrolment |

## Adding a new module (for example `Assessments`)

1. Create `Modules/Assessments/` with `AssessmentsController.cs`, `AssessmentsRepository.cs`, `AssessmentsModels.cs`.
2. Decorate the controller with `[ApiController]`, `[Route("api/assessments")]` and the roles that may use it, e.g. `[Authorize(Roles = Roles.Teacher)]`.
   Every endpoint requires sign-in by default; only add `[AllowAnonymous]` for genuinely public ones.
3. Add your tables as a **new** migration in `Database/Migrations/` (see `Database/README.md`).
4. Register your repository in `Program.cs` next to the others: `builder.Services.AddSingleton<AssessmentsRepository>();`
5. Write SQL with parameters (`$1`, `$2`) and the helpers in `Common/DbExtensions.cs`.
6. Always take the user id from `User.GetUserId()`, never from the request body, and filter by it.

Test-friendly rule: keep each SQL statement in a `private const string` so it is easy to review and run on its own.
