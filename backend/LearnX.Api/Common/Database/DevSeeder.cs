using Dapper;
using LearnX.Api.Common.Security;
using LearnX.Api.Modules.Identity;
using Npgsql;

namespace LearnX.Api.Common.Database;

/// <summary>
/// Creates the first admin, and (only when SEED_DEMO_DATA=true) demo accounts and courses so that
/// every member can start on their module without waiting for the others.
/// </summary>
public static class DevSeeder
{
    public static async Task SeedAsync(IServiceProvider services, IConfiguration config, ILogger logger)
    {
        using var scope = services.CreateScope();
        var store = scope.ServiceProvider.GetRequiredService<IdentityStore>();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();

        var adminEmail = config["ADMIN_EMAIL"];
        var adminPassword = config["ADMIN_PASSWORD"];
        if (string.IsNullOrWhiteSpace(adminEmail) || string.IsNullOrEmpty(adminPassword))
            logger.LogWarning("ADMIN_EMAIL / ADMIN_PASSWORD are not set, so no admin account was created.");
        else if (!PasswordPolicy.IsValid(adminPassword))
            logger.LogWarning("ADMIN_PASSWORD is too weak. {Rule}", PasswordPolicy.Message);
        else if (
            await store.CreateAdminIfMissingAsync(
                config["ADMIN_NAME"] ?? "System Administrator",
                adminEmail,
                adminPassword
            )
            is not null
        )
            logger.LogInformation("Created the admin account from ADMIN_EMAIL.");

        if (!config.GetValue<bool>("SEED_DEMO_DATA"))
            return;
        var demoPassword = config["DEMO_PASSWORD"];
        if (string.IsNullOrEmpty(demoPassword) || !PasswordPolicy.IsValid(demoPassword))
        {
            logger.LogWarning("SEED_DEMO_DATA is on but DEMO_PASSWORD is missing or too weak; demo data skipped.");
            return;
        }
        if (await store.EmailExistsAsync("lecturer@learnx.local"))
            return;

        var lecturerId = await store.CreateLecturerAsync(
            "Demo Lecturer", "lecturer@learnx.local", demoPassword, "LEC-0001", "Department of Science",
            "BSc (Hons)", AccountStatus.Active, false, null
        );
        await store.CreateStudentAsync(
            new RegisterStudentRequest("Demo Student", "student@learnx.local", "LearnX Institute", demoPassword)
        );
        var student = await store.FindByEmailAsync("student@learnx.local");

        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE lecturer_profiles SET approval_status = 'APPROVED', reviewed_at = now() WHERE user_id = @lecturerId",
            new { lecturerId }
        );
        await conn.ExecuteAsync(
            """
            WITH sci AS (INSERT INTO subjects (name, description) VALUES ('Science', 'O/L Science') RETURNING id),
                 maths AS (INSERT INTO subjects (name, description) VALUES ('Mathematics', 'O/L Mathematics') RETURNING id),
                 c1 AS (INSERT INTO courses (subject_id, lecturer_id, course_code, title, description, semester, academic_year, price_lkr, status)
                        SELECT id, @lecturerId, 'SCI-101', 'Grade 10 Science', 'Biology, chemistry and physics basics', 'Term 1', '2026/2027', 2500, 'PUBLISHED' FROM sci RETURNING id),
                 c2 AS (INSERT INTO courses (subject_id, lecturer_id, course_code, title, description, semester, academic_year, price_lkr, status)
                        SELECT id, @lecturerId, 'MAT-101', 'Grade 10 Mathematics', 'Algebra and geometry', 'Term 1', '2026/2027', 3000, 'PUBLISHED' FROM maths RETURNING id),
                 t AS (INSERT INTO course_topics (course_id, name, order_no)
                       SELECT c1.id, x.name, x.n FROM c1, (VALUES ('Photosynthesis', 1), ('Electricity', 2), ('Matter', 3)) AS x(name, n)
                       UNION ALL
                       SELECT c2.id, x.name, x.n FROM c2, (VALUES ('Algebra', 1), ('Geometry', 2)) AS x(name, n))
            INSERT INTO enrollments (student_id, course_id, status, source) SELECT @studentId, id, 'ACTIVE', 'SEED' FROM c1
            """,
            new { lecturerId, studentId = student!.Id }
        );
        await conn.ExecuteAsync(
            "INSERT INTO notifications (user_id, title, message, link) VALUES (@id, 'Welcome to LearnX', 'This is a demo notification.', '/notifications')",
            new { id = student.Id }
        );

        logger.LogInformation(
            "Demo data created: student@learnx.local and lecturer@learnx.local (password = DEMO_PASSWORD)."
        );
    }
}
