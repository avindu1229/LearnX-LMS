using LearnX.Api.Common;
using LearnX.Api.Modules.Auth;
using Microsoft.AspNetCore.Identity;
using Npgsql;

namespace LearnX.Api.Database;

/// <summary>Creates the first admin and, only when asked, demo accounts and sample records for manual testing.</summary>
public class SeedService(NpgsqlDataSource db, UserRepository users, IPasswordHasher<User> hasher, ILogger<SeedService> log)
{
    public async Task EnsureAdminAsync(string? email, string? password)
    {
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return;
        }
        if (password.Length < 8)
        {
            throw new InvalidOperationException("ADMIN_PASSWORD must be at least 8 characters.");
        }
        if (await users.FindByEmailAsync(email) is null)
        {
            await users.CreateAsync(Roles.Admin, "Administrator", email, hasher.HashPassword(null!, password), Statuses.Active);
            log.LogInformation("Created the first admin account {Email}", email);
        }
    }

    public const string DemoTeacher = "demo.teacher@learnx.test";
    public const string DemoPendingTeacher = "demo.pending.teacher@learnx.test";
    public const string DemoStudent = "demo.student@learnx.test";
    public const string DemoStudent2 = "demo.student2@learnx.test";

    /// <summary>Safe to call on every start. Does nothing when the demo teacher already exists.</summary>
    public async Task EnsureDemoDataAsync(string password)
    {
        if (password.Length < 8)
        {
            throw new InvalidOperationException("DEMO_PASSWORD must be at least 8 characters.");
        }
        if (await users.FindByEmailAsync(DemoTeacher) is not null)
        {
            return;
        }

        var hash = hasher.HashPassword(null!, password);
        var teacher = (await users.CreateAsync(Roles.Teacher, "Dr. Nimal Perera", DemoTeacher, hash, Statuses.Active))!;
        var pending = (await users.CreateAsync(Roles.Teacher, "Dr. Ayesha Silva", DemoPendingTeacher, hash, Statuses.Pending))!;
        var student = (await users.CreateAsync(Roles.Student, "Kavindu Silva", DemoStudent, hash, Statuses.Active))!;
        var student2 = (await users.CreateAsync(Roles.Student, "Sanduni Jayasinghe", DemoStudent2, hash, Statuses.Active))!;

        await db.ExecuteAsync("UPDATE teachers SET subject = 'Physics', qualification = 'PhD in Physics' WHERE user_id = $1", teacher.Id);
        await db.ExecuteAsync("UPDATE teachers SET subject = 'Mathematics', qualification = 'MSc in Mathematics' WHERE user_id = $1", pending.Id);
        await db.ExecuteAsync("INSERT INTO teacher_approval_requests (teacher_id) VALUES ($1)", pending.Id);

        var titles = new[] { ("Physics", "Physics"), ("Mathematics", "Mathematics"), ("Chemistry", "Chemistry") };
        foreach (var (title, subject) in titles)
        {
            await db.ExecuteAsync(
                "INSERT INTO courses (teacher_id, title, subject, description, price, status) VALUES ($1, $2, $3, $4, 12500, 'published')",
                teacher.Id, $"{title} • Foundation", subject, $"Foundation course in {subject}.");
        }
        await db.ExecuteAsync(
            "INSERT INTO courses (teacher_id, title, subject, description, price, status) VALUES ($1, 'Biology • Foundation', 'Biology', 'Draft course, not visible to students.', 12500, 'draft')",
            teacher.Id);

        // Back-dated approved enrolments so the revenue chart has something to show.
        var courseIds = await db.QueryAsync("SELECT id FROM courses WHERE status = 'published' ORDER BY id", r => r.GetInt32(0));
        // Kavindu: Physics and Mathematics approved (back-dated). Sanduni: Chemistry approved, Mathematics pending.
        await db.ExecuteAsync(
            "INSERT INTO course_enrolments (course_id, student_id, status, price_at_enrolment, created_at) VALUES ($1, $2, 'approved', 12500, now() - interval '2 months'), ($3, $2, 'approved', 12500, now() - interval '1 month'), ($4, $5, 'approved', 12500, now())",
            courseIds[0], student.Id, courseIds[1], courseIds[2], student2.Id);
        await db.ExecuteAsync(
            "INSERT INTO course_enrolments (course_id, student_id, price_at_enrolment) SELECT id, $2, price FROM courses WHERE id = $1", courseIds[1], student2.Id);

        log.LogInformation("Created demo accounts and sample courses");
    }
}
