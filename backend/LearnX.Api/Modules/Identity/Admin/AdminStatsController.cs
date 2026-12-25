namespace LearnX.Api.Modules.Identity;

/// <summary>Numbers and system health for the admin.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Admin)]
public sealed class AdminStatsController(AccountReviewStore accountReviewStore) : ControllerBase
{
    /// <summary>GET the numbers of users, courses and sign-ins.</summary>
    [HttpGet("stats")]
    public async Task<AdminStats> Stats() => await accountReviewStore.GetStatsAsync();

    /// <summary>System health for the admin dashboard. Shows counts and settings only, never secrets.</summary>
    [HttpGet("health")]
    public async Task<IActionResult> Health(
        [FromServices] Npgsql.NpgsqlDataSource db,
        [FromServices] IConfiguration config
    )
    {
        var watch = System.Diagnostics.Stopwatch.StartNew();
        string database = "OK";
        int migrations = 0,
            sessions = 0;
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            migrations = await Dapper.SqlMapper.ExecuteScalarAsync<int>(
                conn, "SELECT count(*)::int FROM schema_migrations"
            );
            sessions = await Dapper.SqlMapper.ExecuteScalarAsync<int>(
                conn,
                "SELECT count(*)::int FROM user_sessions WHERE revoked_at IS NULL AND expires_at > now()"
            );
        }
        catch (Exception)
        {
            database = "ERROR";
        }
        return Ok(
            new
            {
                database,
                databaseLatencyMs = (int)watch.ElapsedMilliseconds,
                migrationsApplied = migrations,
                activeSessions = sessions,
                emailConfigured = !string.IsNullOrWhiteSpace(config["SMTP_HOST"]),
                serverTime = DateTime.UtcNow,
            }
        );
    }
}
