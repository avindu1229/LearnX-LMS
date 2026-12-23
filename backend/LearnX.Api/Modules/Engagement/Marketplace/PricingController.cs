using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Monthly prices of a course, set by its lecturer or an admin.</summary>
[ApiController]
[Route("api")]
public sealed class PricingController(CourseAccess access, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>The prices of a course.</summary>
    [HttpGet("courses/{courseId:int}/pricing")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Pricing(int courseId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<(int Id, string Period, decimal Price, bool IsActive, int Registrations)>(
            """
            SELECT p.id, p.period, p.price, p.is_active,
                (SELECT count(*)::int FROM course_registrations r WHERE r.course_pricing_id = p.id
                AND r.status <> 'CANCELLED')
            FROM course_pricing p WHERE p.course_id = @courseId ORDER BY p.period
            """,
            new { courseId }
        );
        return Ok(
            rows.Select(r => new
            {
                id = r.Id,
                period = r.Period,
                label = PeriodText.PeriodLabel(r.Period),
                price = r.Price,
                currency = "LKR",
                isActive = r.IsActive,
                registrations = r.Registrations,
            })
        );
    }

    /// <summary>Adds a price for a month.</summary>
    [HttpPost("courses/{courseId:int}/pricing")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> AddPricing(int courseId, PricingInput input)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        try
        {
            await conn.ExecuteAsync(
                "INSERT INTO course_pricing (course_id, period, price) VALUES (@courseId, @Period, @Price)",
                new { courseId, input.Period, input.Price }
            );
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "This month already has a price.", ErrorCodes.Duplicate);
        }
        return StatusCode(201, await PricingRowsAsync(courseId));
    }

    /// <summary>Changes a price.</summary>
    [HttpPut("pricing/{id:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> UpdatePricing(int id, PricingUpdate input)
    {
        await using var conn = await db.OpenConnectionAsync();
        var courseId = await conn.ExecuteScalarAsync<int?>(
            "SELECT course_id FROM course_pricing WHERE id = @id",
            new { id }
        );
        if (courseId is null || !await access.CanManageCourseAsync(courseId.Value, User.GetUserId(), User.GetRole()))
            return NotFound();
        await conn.ExecuteAsync(
            "UPDATE course_pricing SET price = @Price, is_active = @IsActive WHERE id = @id",
            new { id, input.Price, input.IsActive }
        );
        return Ok(await PricingRowsAsync(courseId.Value));
    }

    /// <summary>Reads the prices from the database.</summary>
    private async Task<object> PricingRowsAsync(int courseId) => ((OkObjectResult)await Pricing(courseId)).Value!;
}
