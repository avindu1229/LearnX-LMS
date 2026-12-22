using Dapper;
using LearnX.Api.Common.Activity;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Module 2: subjects, courses, topics and enrolments (API_CONTRACT.md §7.2–7.3).
/// Every action checks the role ([Authorize]) AND ownership (CourseAccess). "Not yours" answers 404 so ids cannot be probed.
/// </summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class CoursesController(
    NpgsqlDataSource db, CourseStore store, CourseAccess access, IEnrollmentService enrollments,
    INotificationService notifications, IActivityLogger activity
) : ControllerBase
{
    // ================= Subjects =================

    [HttpGet("subjects")]
    public async Task<IReadOnlyList<SubjectDto>> Subjects() => await store.SubjectsAsync();

    [HttpPost("admin/subjects")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> CreateSubject(SubjectInput input)
    {
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            var id = await conn.ExecuteScalarAsync<int>(
                "INSERT INTO subjects (name, description) VALUES (@Name, @Description) RETURNING id",
                new { Name = input.Name.Trim(), Description = TextInput.Clean(input.Description) }
            );
            return StatusCode(201, await store.SubjectAsync(id));
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "A subject with this name already exists.", ErrorCodes.Duplicate);
        }
    }

    [HttpPut("admin/subjects/{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> UpdateSubject(int id, SubjectInput input)
    {
        try
        {
            await using var conn = await db.OpenConnectionAsync();
            var n = await conn.ExecuteAsync(
                "UPDATE subjects SET name = @Name, description = @Description WHERE id = @id",
                new
                {
                    id,
                    Name = input.Name.Trim(),
                    Description = TextInput.Clean(input.Description),
                }
            );
            return n == 0 ? NotFound() : Ok(await store.SubjectAsync(id));
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "A subject with this name already exists.", ErrorCodes.Duplicate);
        }
    }

    [HttpDelete("admin/subjects/{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> DeleteSubject(int id)
    {
        var subject = await store.SubjectAsync(id);
        if (subject is null)
            return NotFound();
        if (subject.CourseCount > 0)
            return this.Error(409, "This subject still has courses. Move or delete them first.", ErrorCodes.InUse);
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM subjects WHERE id = @id", new { id });
        return NoContent();
    }

    // ================= Courses =================

    /// <summary>Student: courses with an ACTIVE enrolment. Lecturer: the courses they teach (not archived).</summary>
    [HttpGet("courses/mine")]
    [Authorize(Roles = Roles.StudentOrLecturer)]
    public async Task<IEnumerable<CourseSummary>> Mine() =>
        (await store.MineAsync(User.GetUserId(), User.IsInRole(Roles.Lecturer))).Select(c => c.ToSummary());

    [HttpGet("courses/{courseId:int}")]
    public async Task<IActionResult> Get(int courseId)
    {
        var me = User.GetUserId();
        var role = User.GetRole();
        if (!await access.CanViewCourseAsync(courseId, me, role))
            return NotFound();
        var course = await store.CourseAsync(courseId);
        if (course is null)
            return NotFound();
        if (role == Roles.Student && course.Status != "PUBLISHED")
            return NotFound();
        return Ok(await DetailAsync(course, me, role));
    }

    [HttpPost("courses")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Create(CourseInput input)
    {
        var me = User.GetUserId();
        int lecturerId;
        if (User.IsInRole(Roles.Admin))
        {
            if (input.LecturerId is not int chosen || !await IsActiveLecturerAsync(chosen))
                return this.Error(400, "Choose an approved, active lecturer for this course.");
            lecturerId = chosen;
        }
        else
            lecturerId = me; // a lecturer always creates courses for themselves

        await using var conn = await db.OpenConnectionAsync();
        if (
            !await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM subjects WHERE id = @SubjectId)",
                new { input.SubjectId }
            )
        )
            return this.Error(400, "Choose a subject.");
        try
        {
            var id = await conn.ExecuteScalarAsync<int>(
                """
                INSERT INTO courses (subject_id, lecturer_id, course_code, title, description, semester, academic_year, price_lkr, status)
                VALUES (@SubjectId, @lecturerId, upper(@Code), @Title, @Description, @Semester, @AcademicYear, @PriceLkr, 'DRAFT')
                RETURNING id
                """,
                new
                {
                    input.SubjectId,
                    lecturerId,
                    Code = input.CourseCode.Trim(),
                    Title = input.Title.Trim(),
                    Description = TextInput.Clean(input.Description),
                    Semester = TextInput.Clean(input.Semester),
                    AcademicYear = TextInput.Clean(input.AcademicYear),
                    input.PriceLkr,
                }
            );
            await activity.LogAsync(
                me, "COURSE_CREATED", $"Course {input.CourseCode.Trim().ToUpperInvariant()} created"
            );
            return StatusCode(201, await DetailAsync((await store.CourseAsync(id))!, me, User.GetRole()));
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "This course code is already used.", ErrorCodes.Duplicate);
        }
    }

    [HttpPut("courses/{courseId:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Update(int courseId, CourseInput input)
    {
        var me = User.GetUserId();
        if (!await access.CanManageCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        int? newLecturer = null;
        if (User.IsInRole(Roles.Admin) && input.LecturerId is int chosen)
        {
            if (!await IsActiveLecturerAsync(chosen))
                return this.Error(400, "Choose an approved, active lecturer for this course.");
            newLecturer = chosen;
        }
        await using var conn = await db.OpenConnectionAsync();
        try
        {
            await conn.ExecuteAsync(
                """
                UPDATE courses SET subject_id = @SubjectId, course_code = upper(@Code), title = @Title, description = @Description,
                       semester = @Semester, academic_year = @AcademicYear, price_lkr = @PriceLkr,
                       lecturer_id = COALESCE(@newLecturer, lecturer_id), updated_at = now()
                WHERE id = @courseId
                """,
                new
                {
                    courseId,
                    input.SubjectId,
                    Code = input.CourseCode.Trim(),
                    Title = input.Title.Trim(),
                    Description = TextInput.Clean(input.Description),
                    Semester = TextInput.Clean(input.Semester),
                    AcademicYear = TextInput.Clean(input.AcademicYear),
                    input.PriceLkr,
                    newLecturer,
                }
            );
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return this.Error(409, "This course code is already used.", ErrorCodes.Duplicate);
        }
        catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            return this.Error(400, "Choose a subject.");
        }
        return Ok(await DetailAsync((await store.CourseAsync(courseId))!, me, User.GetRole()));
    }

    /// <summary>DRAFT → PUBLISHED → ARCHIVED (and back). Publishing needs at least one topic.</summary>
    [HttpPost("courses/{courseId:int}/status")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> SetStatus(int courseId, CourseStatusInput input)
    {
        var me = User.GetUserId();
        if (!await access.CanManageCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        var course = (await store.CourseAsync(courseId))!;
        if (input.Status == "PUBLISHED" && course.TopicCount == 0)
            return this.Error(409, "Add at least one topic before publishing the course.", ErrorCodes.InvalidState);
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE courses SET status = @Status, updated_at = now() WHERE id = @courseId",
            new { courseId, input.Status }
        );
        await activity.LogAsync(me, "COURSE_STATUS", $"Course {course.CourseCode} set to {input.Status}");
        return Ok(await DetailAsync((await store.CourseAsync(courseId))!, me, User.GetRole()));
    }

    [HttpGet("admin/courses")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<PagedResult<CourseSummary>> AdminCourses(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] int? subjectId,
        [FromQuery] int? lecturerId,
        [FromQuery] PageQuery paging
    ) =>
        await store.SearchAsync(
            search,
            status is "DRAFT" or "PUBLISHED" or "ARCHIVED" ? status : null,
            subjectId,
            lecturerId,
            paging
        );

    /// <summary>Lecturers to choose from when an admin creates or reassigns a course (names only).</summary>
    [HttpGet("admin/lecturer-options")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IEnumerable<PersonRef>> LecturerOptions()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<PersonRef>(
            """
            SELECT u.id, u.full_name FROM users u JOIN lecturer_profiles lp ON lp.user_id = u.id
            WHERE u.role = 'lecturer' AND u.status = 'ACTIVE' AND lp.approval_status = 'APPROVED' ORDER BY u.full_name
            """
        );
    }

    /// <summary>Students in a course. Only the course's lecturer or an admin. No emails (not needed here).</summary>
    [HttpGet("courses/{courseId:int}/students")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Students(int courseId, [FromQuery] string? search, [FromQuery] PageQuery paging)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        return Ok(await store.StudentsAsync(courseId, search, paging));
    }

    /// <summary>Admin adds a student to a course by hand (testing, scholarships). Source ADMIN.</summary>
    [HttpPost("admin/enrollments")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Enroll(EnrollInput input)
    {
        await using var conn = await db.OpenConnectionAsync();
        var ok = await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (SELECT 1 FROM users WHERE id = @StudentId AND role = 'student' AND status = 'ACTIVE')
               AND EXISTS (SELECT 1 FROM courses WHERE id = @CourseId)
            """,
            input
        );
        if (!ok)
            return this.Error(400, "Choose an active student and an existing course.");
        await enrollments.ActivateAsync(input.StudentId, input.CourseId, "ADMIN");
        var course = (await store.CourseAsync(input.CourseId))!;
        await notifications.NotifyAsync(
            input.StudentId,
            new NotificationRequest(
                "COURSE", "You were added to a course", $"You can now open {course.Title}.",
                $"/courses/{course.Id}", "COURSE", course.Id
            )
        );
        await activity.LogAsync(
            input.StudentId, "ENROLLED_BY_ADMIN", $"Added to {course.CourseCode}", User.GetUserId()
        );
        return StatusCode(201, new { message = "Student enrolled." });
    }

    [HttpDelete("admin/enrollments/{studentId:int}/{courseId:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Unenroll(int studentId, int courseId)
    {
        await enrollments.CancelAsync(studentId, courseId);
        await activity.LogAsync(studentId, "ENROLMENT_CANCELLED", $"Removed from course {courseId}", User.GetUserId());
        return NoContent();
    }

    // ================= Topics =================

    [HttpGet("courses/{courseId:int}/topics")]
    public async Task<IActionResult> Topics(int courseId)
    {
        if (!await access.CanViewCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        return Ok(await store.TopicsAsync(courseId, User.IsInRole(Roles.Student)));
    }

    [HttpPost("courses/{courseId:int}/topics")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> CreateTopic(int courseId, TopicInput input)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO course_topics (course_id, name, description, order_no)
            VALUES (@courseId, @Name, @Description, (SELECT COALESCE(max(order_no), 0) + 1 FROM course_topics WHERE course_id = @courseId))
            RETURNING id
            """,
            new
            {
                courseId,
                Name = input.Name.Trim(),
                Description = TextInput.Clean(input.Description),
            }
        );
        return StatusCode(201, await store.TopicAsync(id));
    }

    [HttpPut("topics/{topicId:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> UpdateTopic(int topicId, TopicInput input)
    {
        var courseId = await access.GetCourseIdForTopicAsync(topicId);
        if (courseId is null || !await access.CanManageCourseAsync(courseId.Value, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE course_topics SET name = @Name, description = @Description WHERE id = @topicId",
            new
            {
                topicId,
                Name = input.Name.Trim(),
                Description = TextInput.Clean(input.Description),
            }
        );
        return Ok(await store.TopicAsync(topicId));
    }

    [HttpPut("courses/{courseId:int}/topics/order")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> ReorderTopics(int courseId, TopicOrderInput input)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var existing = (
            await conn.QueryAsync<int>("SELECT id FROM course_topics WHERE course_id = @courseId", new { courseId })
        ).ToHashSet();
        if (
            input.TopicIds.Length != existing.Count
            || !input.TopicIds.All(existing.Contains)
            || input.TopicIds.Distinct().Count() != existing.Count
        )
            return this.Error(400, "Send every topic of the course exactly once, in the new order.");
        await using var tx = await conn.BeginTransactionAsync();
        for (var i = 0; i < input.TopicIds.Length; i++)
            await conn.ExecuteAsync(
                "UPDATE course_topics SET order_no = @n WHERE id = @id",
                new { n = i + 1, id = input.TopicIds[i] },
                tx
            );
        await tx.CommitAsync();
        return NoContent();
    }

    [HttpDelete("topics/{topicId:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> DeleteTopic(int topicId)
    {
        var courseId = await access.GetCourseIdForTopicAsync(topicId);
        if (courseId is null || !await access.CanManageCourseAsync(courseId.Value, User.GetUserId(), User.GetRole()))
            return NotFound();
        if (await store.TopicInUseAsync(topicId))
            return this.Error(
                409,
                "This topic still has materials, questions or flashcards. Move or archive them first.",
                ErrorCodes.InUse
            );
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM course_topics WHERE id = @topicId", new { topicId });
        return NoContent();
    }

    // ================= Helpers =================

    private async Task<CourseDetail> DetailAsync(CourseRow c, int me, string role)
    {
        var topics = await store.TopicsAsync(c.Id, role == Roles.Student);
        var enrollment = role == Roles.Student ? await store.EnrollmentStatusAsync(c.Id, me) : null;
        return new CourseDetail(
            c.Id,
            c.CourseCode,
            c.Title,
            new SubjectRef(c.SubjectId, c.SubjectName),
            new PersonRef(c.LecturerId, c.LecturerName),
            c.Semester,
            c.AcademicYear,
            c.Status,
            c.TopicCount,
            c.StudentCount,
            c.PriceLkr,
            c.Description,
            topics,
            role == Roles.Lecturer && c.LecturerId == me,
            enrollment,
            c.CreatedAt,
            c.UpdatedAt
        );
    }

    private async Task<bool> IsActiveLecturerAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (SELECT 1 FROM users u JOIN lecturer_profiles lp ON lp.user_id = u.id
                           WHERE u.id = @id AND u.role = 'lecturer' AND u.status = 'ACTIVE' AND lp.approval_status = 'APPROVED')
            """,
            new { id }
        );
    }

}
