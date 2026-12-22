using Dapper;
using LearnX.Api.Common.Engagement;
using LearnX.Api.Common.Files;
using LearnX.Api.Common.Notifications;
using LearnX.Api.Common.Security;
using LearnX.Api.Common.Web;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Npgsql;

namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Module 2: learning materials (API_CONTRACT.md §7.4). Files go through IFileStorage (type, signature and size checked,
/// random file name, never a path in the answer). Students only ever see PUBLISHED materials of their ACTIVE courses.
/// </summary>
[ApiController]
[Route("api")]
[Authorize]
public sealed class MaterialsController(
    NpgsqlDataSource db, CourseAccess access, IFileStorage files, MaterialIndexer indexer,
    INotificationService notifications, IEngagementService engagement, ILearningResources resources
) : ControllerBase
{
    private const string MaterialSelect = """
        SELECT m.id, m.course_id, m.topic_id, t.name AS topic_name, m.title, m.description, m.kind, m.language, m.status, m.text_status,
               m.file_id, f.original_name AS file_name, f.size_bytes AS file_size, f.content_type, m.url, m.note_text,
               m.uploaded_by AS uploaded_by_id, u.full_name AS uploaded_by_name, m.uploaded_at, m.updated_at, m.published_at,
               CASE WHEN @studentId::int IS NULL THEN NULL
                    ELSE EXISTS (SELECT 1 FROM material_progress p WHERE p.material_id = m.id AND p.student_id = @studentId AND p.completed_at IS NOT NULL)
               END AS is_completed
        FROM course_materials m
        JOIN course_topics t ON t.id = m.topic_id
        JOIN users u ON u.id = m.uploaded_by
        LEFT JOIN stored_files f ON f.id = m.file_id
        """;

    [HttpGet("courses/{courseId:int}/materials")]
    public async Task<IActionResult> List(
        int courseId,
        [FromQuery] int? topicId,
        [FromQuery] string? language,
        [FromQuery] string? status
    )
    {
        var me = User.GetUserId();
        if (!await access.CanViewCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        var student = User.IsInRole(Roles.Student);
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<MaterialRow>(
            MaterialSelect
                + " "
                + """
                 WHERE m.course_id = @courseId
                   AND (@topicId::int IS NULL OR m.topic_id = @topicId)
                   AND (@language::text IS NULL OR m.language = @language)
                   AND (CASE WHEN @student THEN m.status = 'PUBLISHED'
                             WHEN @status::text IS NULL THEN m.status <> 'ARCHIVED' ELSE m.status = @status END)
                 ORDER BY t.order_no, m.uploaded_at
                """,
            new
            {
                courseId,
                topicId,
                language,
                status,
                student,
                studentId = student ? me : (int?)null,
            }
        );
        return Ok(rows.Select(r => r.ToDto(false)));
    }

    /// <summary>One material. For a NOTE the text is included. A student opening it counts as "last opened" (Continue learning).</summary>
    [HttpGet("materials/{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var (row, error) = await LoadForViewAsync(id);
        if (row is null)
            return error!;
        if (User.IsInRole(Roles.Student))
            await TouchAsync(User.GetUserId(), id);
        return Ok(row.ToDto(true));
    }

    [HttpPost("courses/{courseId:int}/materials")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    [EnableRateLimiting("upload")]
    [RequestSizeLimit(30_000_000)]
    public async Task<IActionResult> Create(int courseId, [FromForm] MaterialForm form)
    {
        var me = User.GetUserId();
        if (!await access.CanManageCourseAsync(courseId, me, User.GetRole()))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(form.TopicId) != courseId)
            return this.Error(400, "Choose a topic of this course.");

        if (CheckNewMaterial(form) is { } problem)
            return this.Error(400, problem);

        var kind = form.File is not null ? "FILE" : string.IsNullOrWhiteSpace(form.Url) ? "NOTE" : "LINK";
        int? fileId = null;
        if (form.File is not null)
            fileId = (await files.SaveAsync(form.File, FileCategory.Material, me)).Id; // bad file -> 413/415

        var id = await InsertAsync(courseId, form, kind, fileId, me);
        if (kind != "LINK")
            await indexer.IndexAsync(id);
        if (form.Publish)
            await NotifyPublishedAsync(courseId, id, form.Title.Trim());
        return StatusCode(201, (await LoadAsync(id, null))!.ToDto(true));
    }

    [HttpPut("materials/{id:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Update(int id, MaterialUpdateInput input)
    {
        var row = await LoadAsync(id, null);
        if (row is null || !await access.CanManageCourseAsync(row.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        if (await access.GetCourseIdForTopicAsync(input.TopicId) != row.CourseId)
            return this.Error(400, "Choose a topic of this course.");
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE course_materials SET title = @Title, description = @Description, topic_id = @TopicId, language = @Language, status = @Status,
                   published_at = CASE WHEN @Status = 'PUBLISHED' AND published_at IS NULL THEN now() ELSE published_at END, updated_at = now()
            WHERE id = @id
            """,
            new
            {
                id,
                Title = input.Title.Trim(),
                Description = Clean(input.Description),
                input.TopicId,
                input.Language,
                input.Status,
            },
            tx
        );
        await conn.ExecuteAsync(
            "UPDATE material_sections SET topic_id = @TopicId WHERE material_id = @id",
            new { id, input.TopicId },
            tx
        );
        await tx.CommitAsync();
        if (input.Status == "PUBLISHED" && row.PublishedAt is null)
            await NotifyPublishedAsync(row.CourseId, id, input.Title.Trim());
        return Ok((await LoadAsync(id, null))!.ToDto(true));
    }

    /// <summary>Replace the file of a FILE material. The old file stays on disk for history.</summary>
    [HttpPost("materials/{id:int}/file")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    [EnableRateLimiting("upload")]
    [RequestSizeLimit(30_000_000)]
    public async Task<IActionResult> ReplaceFile(int id, IFormFile file)
    {
        var row = await LoadAsync(id, null);
        if (row is null || !await access.CanManageCourseAsync(row.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        if (row.Kind != "FILE")
            return this.Error(409, "Only file materials have a file to replace.", ErrorCodes.InvalidState);
        var saved = await files.SaveAsync(file, FileCategory.Material, User.GetUserId());
        await using (var conn = await db.OpenConnectionAsync())
            await conn.ExecuteAsync(
                "UPDATE course_materials SET file_id = @fileId, text_status = 'PENDING', updated_at = now() WHERE id = @id",
                new { id, fileId = saved.Id }
            );
        await indexer.IndexAsync(id);
        return Ok((await LoadAsync(id, null))!.ToDto(true));
    }

    /// <summary>"Delete" = archive: students stop seeing it, history (and the file) stays.</summary>
    [HttpDelete("materials/{id:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Archive(int id)
    {
        var row = await LoadAsync(id, null);
        if (row is null || !await access.CanManageCourseAsync(row.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            "UPDATE course_materials SET status = 'ARCHIVED', updated_at = now() WHERE id = @id",
            new { id }
        );
        return NoContent();
    }

    [HttpPost("materials/{id:int}/reindex")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> Reindex(int id)
    {
        var row = await LoadAsync(id, null);
        if (row is null || !await access.CanManageCourseAsync(row.CourseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await indexer.IndexAsync(id);
        return Accepted();
    }

    /// <summary>The file itself, only after the access check. PDFs open in the browser.</summary>
    [HttpGet("materials/{id:int}/download")]
    public async Task<IActionResult> Download(int id)
    {
        var (row, error) = await LoadForViewAsync(id);
        if (row is null)
            return error!;
        if (row.FileId is not int fileId)
            return NotFound();
        var opened = await files.OpenAsync(fileId);
        if (opened is null)
            return NotFound();
        if (User.IsInRole(Roles.Student))
            await TouchAsync(User.GetUserId(), id);
        return this.FileResult(opened.Value.Content, opened.Value.Info);
    }

    [HttpPost("materials/{id:int}/complete")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Complete(int id)
    {
        var (row, error) = await LoadForViewAsync(id);
        if (row is null)
            return error!;
        var me = User.GetUserId();
        await using (var conn = await db.OpenConnectionAsync())
            await conn.ExecuteAsync(
                """
                INSERT INTO material_progress (student_id, material_id, last_opened_at, completed_at) VALUES (@me, @id, now(), now())
                ON CONFLICT (student_id, material_id) DO UPDATE SET completed_at = COALESCE(material_progress.completed_at, now()), last_opened_at = now()
                """,
                new { me, id }
            );
        await engagement.RecordActivityAsync(me, LearningActivity.LessonCompleted, "MATERIAL", id, row.CourseId);
        return NoContent();
    }

    /// <summary>Continue learning: the 5 most recently opened materials and how far the student is in each course.</summary>
    [HttpGet("me/learning/continue")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> Continue()
    {
        var me = User.GetUserId();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync(
            """
            SELECT m.id AS material_id, m.title, m.kind, c.id AS course_id, c.title AS course_title, t.name AS topic_name, p.last_opened_at,
                   (SELECT round(100.0 * count(*) FILTER (WHERE p2.completed_at IS NOT NULL) / NULLIF(count(m2.id), 0))::int
                      FROM course_materials m2
                      LEFT JOIN material_progress p2 ON p2.material_id = m2.id AND p2.student_id = @me
                      WHERE m2.course_id = c.id AND m2.status = 'PUBLISHED') AS progress
            FROM material_progress p
            JOIN course_materials m ON m.id = p.material_id AND m.status = 'PUBLISHED'
            JOIN courses c ON c.id = m.course_id
            JOIN course_topics t ON t.id = m.topic_id
            JOIN enrollments e ON e.course_id = c.id AND e.student_id = @me AND e.status = 'ACTIVE'
            WHERE p.student_id = @me
            ORDER BY p.last_opened_at DESC LIMIT 5
            """,
            new { me }
        );
        return Ok(
            rows.Select(r => new
            {
                materialId = (int)r.material_id,
                title = (string)r.title,
                kind = (string)r.kind,
                courseId = (int)r.course_id,
                courseTitle = (string)r.course_title,
                topicName = (string)r.topic_name,
                lastOpenedAt = (DateTime)r.last_opened_at,
                progress = (int?)r.progress ?? 0,
            })
        );
    }

    [HttpGet("topics/{topicId:int}/resources")]
    public async Task<IActionResult> TopicResources(int topicId, [FromQuery] string? language)
    {
        var courseId = await access.GetCourseIdForTopicAsync(topicId);
        if (courseId is null || !await access.CanViewCourseAsync(courseId.Value, User.GetUserId(), User.GetRole()))
            return NotFound();
        return Ok(await resources.ForTopicAsync(topicId, language is "SI" or "BI" ? language : "EN"));
    }

    // ---------- helpers ----------

    private async Task<MaterialRow?> LoadAsync(int id, int? studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleOrDefaultAsync<MaterialRow>(
            MaterialSelect + " WHERE m.id = @id",
            new { id, studentId }
        );
    }

    /// <summary>Loads a material the caller may see; students: only PUBLISHED in an ACTIVE course.</summary>
    private async Task<(MaterialRow? Row, IActionResult? Error)> LoadForViewAsync(int id)
    {
        var me = User.GetUserId();
        var student = User.IsInRole(Roles.Student);
        var row = await LoadAsync(id, student ? me : null);
        if (row is null || !await access.CanViewCourseAsync(row.CourseId, me, User.GetRole()))
            return (null, NotFound());
        if (student && row.Status != "PUBLISHED")
            return (null, NotFound());
        return (row, null);
    }

    private async Task TouchAsync(int studentId, int materialId)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            INSERT INTO material_progress (student_id, material_id) VALUES (@studentId, @materialId)
            ON CONFLICT (student_id, material_id) DO UPDATE SET last_opened_at = now()
            """,
            new { studentId, materialId }
        );
    }

    private Task NotifyPublishedAsync(int courseId, int materialId, string title) =>
        notifications.NotifyCourseStudentsAsync(
            courseId,
            new NotificationRequest(
                "MATERIAL", "New material", $"New material: {title}", $"/courses/{courseId}",
                "MATERIAL", materialId
            )
        );

    private static string? Clean(string? v) => string.IsNullOrWhiteSpace(v) ? null : v.Trim();

    /// <summary>A new material is exactly one thing: a file, a note or a link. Returns the problem, or null if it is fine.</summary>
    private static string? CheckNewMaterial(MaterialForm form)
    {
        var given = new[]
        {
            form.File is not null, !string.IsNullOrWhiteSpace(form.Text), !string.IsNullOrWhiteSpace(form.Url),
        };
        if (given.Count(yes => yes) != 1)
            return "Add exactly one of: a file, a note, or a link.";
        if (
            form.Url is { } url
            && !url.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
            && !url.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
        )
            return "Links must start with https://";
        return null;
    }

    /// <summary>Saves a new material and returns its id. Links have no text, so they are never searched.</summary>
    private async Task<int> InsertAsync(int courseId, MaterialForm form, string kind, int? fileId, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO course_materials (course_id, topic_id, title, description, kind, file_id, note_text, url, language, status, text_status, uploaded_by, published_at)
            VALUES (@courseId, @TopicId, @Title, @Description, @kind, @fileId, @note, @url, @Language, @status,
                    CASE WHEN @kind = 'LINK' THEN 'NO_TEXT' ELSE 'PENDING' END, @me, CASE WHEN @status = 'PUBLISHED' THEN now() END)
            RETURNING id
            """,
            new
            {
                courseId,
                form.TopicId,
                Title = form.Title.Trim(),
                Description = Clean(form.Description),
                kind,
                fileId,
                note = kind == "NOTE" ? form.Text!.Trim() : null,
                url = kind == "LINK" ? form.Url!.Trim() : null,
                form.Language,
                status = form.Publish ? "PUBLISHED" : "DRAFT",
                me,
            }
        );
    }
}
