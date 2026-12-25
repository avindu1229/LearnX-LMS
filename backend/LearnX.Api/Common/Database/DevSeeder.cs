using LearnX.Api.Modules.Identity;

namespace LearnX.Api.Common.Database;

/// <summary>
/// Creates the first admin, and (only when SEED_DEMO_DATA=true) demo accounts and courses so that
/// every member can start on their module without waiting for the others.
/// </summary>
public static class DevSeeder
{
    /// <summary>Creates the admin, and the demo users when DEMO_PASSWORD is set.</summary>
    public static async Task SeedAsync(IServiceProvider services, IConfiguration config, ILogger logger)
    {
        using var scope = services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserStore>();
        var accounts = scope.ServiceProvider.GetRequiredService<AccountCreator>();
        var lecturers = scope.ServiceProvider.GetRequiredService<LecturerCreator>();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();

        await FirstAdmin.CreateAsync(scope.ServiceProvider.GetRequiredService<AdminCreator>(), config, logger);
        if (!config.GetValue<bool>("SEED_DEMO_DATA"))
            return;
        var demoPassword = config["DEMO_PASSWORD"];
        if (string.IsNullOrEmpty(demoPassword) || !PasswordPolicy.IsValid(demoPassword))
        {
            logger.LogWarning("SEED_DEMO_DATA is on but DEMO_PASSWORD is missing or too weak; demo data skipped.");
            return;
        }
        if (await users.EmailExistsAsync("lecturer@learnx.local"))
            return;

        var lecturerId = await lecturers.CreateLecturerAsync(
            new NewLecturer
            {
                FullName = "Demo Lecturer",
                Email = "lecturer@learnx.local",
                Phone = "0771234567",
                Password = demoPassword,
                Status = AccountStatus.Active,
                Department = "Department of Science",
                Qualification = "BSc (Hons)",
            }
        );
        await accounts.CreateStudentAsync(
            new RegisterStudentRequest(
                "Demo Student", "student@learnx.local", "0777654321", "LearnX Institute", demoPassword
            )
        );
        var student = await users.FindByEmailAsync("student@learnx.local");

        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE lecturer_profiles SET approval_status = 'APPROVED', reviewed_at = now()
            WHERE user_id = @lecturerId
            """,
            new { lecturerId }
        );
        await DemoCourses.CreateAsync(conn, lecturerId!.Value, student!.Id);
        await conn.ExecuteAsync(
            """
            INSERT INTO notifications (user_id, title, message, link)
            VALUES (@id, 'Welcome to LearnX', 'This is a demo notification.', '/notifications')
            """,
            new { id = student.Id }
        );

        logger.LogInformation(
            "Demo data created: student@learnx.local and lecturer@learnx.local (password = DEMO_PASSWORD)."
        );
    }
}
