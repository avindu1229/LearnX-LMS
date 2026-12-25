namespace LearnX.Api.Modules.Courses;

/// <summary>The pages of a class: its months, and the lessons of one month.</summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class ClassPagesController(
    ClassAccess classAccess, CourseAccess access, PackageStore packageStore, CourseStore courseStore,
    MonthStore monthStore, LessonsReader lessons
) : ControllerBase
{
    /// <summary>The student who asks, or null for a lecturer and an admin.</summary>
    private int? StudentId => User.IsInRole(Roles.Student) ? User.GetUserId() : null;

    /// <summary>GET /api/packages/{id}: one class with all its months.</summary>
    [HttpGet("packages/{packageId:int}")]
    public async Task<IActionResult> Class(int packageId)
    {
        var found = await packageStore.PackageAsync(packageId, StudentId);
        if (found is null || !await classAccess.CanLookAsync(found.CourseId, User))
            return NotFound();
        var course = (await courseStore.CourseAsync(found.CourseId))!;
        var months = await monthStore.MonthsAsync(packageId, StudentId);
        return Ok(new ClassPage(found, course.ToSummary(), IsOwner(course), months));
    }

    /// <summary>GET /api/packages/{id}/months/{period}: the lessons of one month. A closed month shows only titles and dates.</summary>
    [HttpGet("packages/{packageId:int}/months/{period}")]
    public async Task<IActionResult> Month(int packageId, string period)
    {
        var found = await packageStore.PackageAsync(packageId, StudentId);
        if (found is null || !await classAccess.CanLookAsync(found.CourseId, User))
            return NotFound();
        if (await monthStore.MonthAsync(packageId, period, StudentId) is not { } month)
            return NotFound();
        var course = (await courseStore.CourseAsync(found.CourseId))!;
        return Ok(await lessons.ReadAsync(course, IsOwner(course), StudentId, found, month));
    }

    /// <summary>GET /api/courses/{id}/open-lessons: the lessons without a month, for every student of the course.</summary>
    [HttpGet("courses/{courseId:int}/open-lessons")]
    public async Task<IActionResult> OpenLessons(int courseId)
    {
        if (!await access.CanViewCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        var course = (await courseStore.CourseAsync(courseId))!;
        return Ok(await lessons.ReadAsync(course, IsOwner(course), StudentId, null, null));
    }

    /// <summary>True for the lecturer of the course.</summary>
    private bool IsOwner(CourseRow course) => User.IsInRole(Roles.Lecturer) && course.LecturerId == User.GetUserId();
}
