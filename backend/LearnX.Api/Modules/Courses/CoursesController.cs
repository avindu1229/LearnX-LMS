using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;
using Dapper;
using LearnX.Api.Common.Security;
using LearnX.Api.Modules.Engagement;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace LearnX.Api.Modules.Courses;

public sealed class CourseSummary
{
    public int Id { get; init; }
    public string CourseCode { get; init; } = "";
    public string Title { get; init; } = "";
    public string SubjectName { get; init; } = "";
    public string LecturerName { get; init; } = "";
    public string Status { get; init; } = "";
    public decimal PriceLkr { get; init; }
}

public sealed record SubjectDto(int Id, string Name, string? Description);
public sealed record LecturerOptionDto(int Id, string FullName, string Email);
public sealed record TopicDto(int Id, string Name, string? Description, int OrderNo);

public sealed record CourseContentDto(
    int Id,
    int CourseId,
    int? TopicId,
    string? TopicName,
    string ItemType,
    string? Platform,
    string Title,
    string? Description,
    string? Url,
    string? FileName,
    DateTime? ScheduledAt,
    DateTime CreatedAt);

public sealed record CourseQuizSummaryDto(
    int Id,
    int CourseId,
    int? TopicId,
    string Title,
    string? Description,
    int TimeLimitMinutes,
    bool IsPublished,
    int QuestionCount,
    DateTime CreatedAt);

public sealed record CourseDetailDto(
    int Id,
    string CourseCode,
    string Title,
    string? Description,
    string SubjectName,
    int LecturerId,
    string LecturerName,
    string? Semester,
    string? AcademicYear,
    decimal PriceLkr,
    string Status,
    IReadOnlyList<TopicDto> Topics,
    IReadOnlyList<CourseContentDto> Contents,
    IReadOnlyList<CourseQuizSummaryDto> Quizzes);

public sealed record QuizQuestionDto(
    int Id,
    string QuestionText,
    string OptionA,
    string OptionB,
    string OptionC,
    string OptionD,
    string? CorrectOption);

public sealed record QuizAttemptDto(
    long Id,
    int Score,
    int TotalQuestions,
    DateTime SubmittedAt);

public sealed record QuizDetailDto(
    int Id,
    int CourseId,
    string Title,
    string? Description,
    int TimeLimitMinutes,
    IReadOnlyList<QuizQuestionDto> Questions,
    IReadOnlyList<QuizAttemptDto> Attempts);

public sealed record CreateSubjectRequest([Required, MinLength(2), MaxLength(100)] string Name, string? Description);

public sealed record CreateCourseRequest(
    [Required] int SubjectId,
    int? LecturerId,
    [Required, MinLength(2), MaxLength(20)] string CourseCode,
    [Required, MinLength(3), MaxLength(150)] string Title,
    string? Description,
    string? Semester,
    string? AcademicYear,
    [Range(0, 1000000)] decimal PriceLkr,
    string? Status);

public sealed record CreateTopicRequest([Required, MinLength(2), MaxLength(150)] string Name, string? Description);

public sealed record CreateQuizQuestionRequest(
    [Required] string QuestionText,
    [Required] string OptionA,
    [Required] string OptionB,
    [Required] string OptionC,
    [Required] string OptionD,
    [Required] string CorrectOption);

public sealed record CreateQuizRequest(
    [Required, MinLength(2), MaxLength(150)] string Title,
    string? Description,
    int? TopicId,
    [Range(1, 180)] int TimeLimitMinutes,
    [Required, MinLength(1)] List<CreateQuizQuestionRequest> Questions);

public sealed record SubmitQuizAttemptRequest([Required] Dictionary<int, string> Answers);

[ApiController]
[Route("api/courses")]
[Authorize]
public sealed class CoursesController(
    NpgsqlDataSource db,
    CourseAccess access,
    IWebHostEnvironment env,
    IConfiguration config,
    IGamificationService gamification) : ControllerBase
{
    private const long MaxMaterialBytes = 20 * 1024 * 1024;
    private static readonly HashSet<string> AllowedMaterialExts = new(StringComparer.OrdinalIgnoreCase)
    {
        ".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt", ".zip", ".png", ".jpg", ".jpeg"
    };

    private string GetMaterialDir()
    {
        var configured = config["COURSE_MATERIALS_PATH"];
        var dir = string.IsNullOrWhiteSpace(configured)
            ? Path.Combine(env.ContentRootPath, "App_Data", "course-materials")
            : configured;
        Directory.CreateDirectory(dir);
        return dir;
    }

    /// <summary>"My courses": a student's ACTIVE enrolments, or the courses a lecturer teaches.</summary>
    [HttpGet("mine")]
    [Authorize(Roles = Roles.StudentOrLecturer)]
    public async Task<IEnumerable<CourseSummary>> Mine()
    {
        var me = User.GetUserId();
        var filter = User.IsInRole(Roles.Lecturer)
            ? "c.lecturer_id = @me"
            : "EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.student_id = @me AND e.status = 'ACTIVE')";

        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<CourseSummary>($"""
            SELECT c.id, c.course_code, c.title, s.name AS subject_name, u.full_name AS lecturer_name, c.status, c.price_lkr
            FROM courses c
            JOIN subjects s ON s.id = c.subject_id
            JOIN users u ON u.id = c.lecturer_id
            WHERE {filter}
            ORDER BY c.title
            """, new { me });
    }

    [HttpGet("all")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IEnumerable<CourseSummary>> All()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<CourseSummary>("""
            SELECT c.id, c.course_code, c.title, s.name AS subject_name, u.full_name AS lecturer_name, c.status, c.price_lkr
            FROM courses c
            JOIN subjects s ON s.id = c.subject_id
            JOIN users u ON u.id = c.lecturer_id
            ORDER BY c.created_at DESC, c.course_code
            """);
    }

    [HttpGet("subjects")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IEnumerable<SubjectDto>> Subjects()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<SubjectDto>("SELECT id, name, description FROM subjects ORDER BY name");
    }

    [HttpPost("subjects")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> CreateSubject([FromBody] CreateSubjectRequest req)
    {
        await using var conn = await db.OpenConnectionAsync();
        var name = req.Name.Trim();
        var exists = await conn.ExecuteScalarAsync<bool>("SELECT EXISTS (SELECT 1 FROM subjects WHERE lower(name) = lower(@name))", new { name });
        if (exists) return Conflict(new { error = "A subject with this name already exists." });

        var id = await conn.ExecuteScalarAsync<int>(
            "INSERT INTO subjects (name, description) VALUES (@name, @desc) RETURNING id",
            new { name, desc = string.IsNullOrWhiteSpace(req.Description) ? null : req.Description.Trim() });
        return Ok(new SubjectDto(id, name, req.Description?.Trim()));
    }

    [HttpGet("lecturers")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IEnumerable<LecturerOptionDto>> Lecturers()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QueryAsync<LecturerOptionDto>(
            "SELECT id, full_name, email FROM users WHERE role = 'lecturer' AND status = 'ACTIVE' ORDER BY full_name");
    }

    [HttpPost]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> CreateCourse([FromBody] CreateCourseRequest req)
    {
        var me = User.GetUserId();
        var lecturerId = User.IsInRole(Roles.Admin) && req.LecturerId is > 0 ? req.LecturerId.Value : me;
        var code = req.CourseCode.Trim().ToUpperInvariant();
        var status = string.IsNullOrWhiteSpace(req.Status) ? "PUBLISHED" : req.Status.Trim().ToUpperInvariant();
        if (status is not ("DRAFT" or "PUBLISHED"))
            return BadRequest(new { error = "Initial status must be DRAFT or PUBLISHED." });

        await using var conn = await db.OpenConnectionAsync();
        var codeExists = await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM courses WHERE lower(course_code) = lower(@code))", new { code });
        if (codeExists) return Conflict(new { error = $"Course code '{code}' already exists." });

        var subjectExists = await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM subjects WHERE id = @id)", new { id = req.SubjectId });
        if (!subjectExists) return BadRequest(new { error = "Selected subject not found." });

        var id = await conn.ExecuteScalarAsync<int>("""
            INSERT INTO courses (subject_id, lecturer_id, course_code, title, description, semester, academic_year, price_lkr, status)
            VALUES (@subjectId, @lecturerId, @code, @title, @desc, @semester, @year, @price, @status)
            RETURNING id
            """, new
        {
            subjectId = req.SubjectId,
            lecturerId,
            code,
            title = req.Title.Trim(),
            desc = string.IsNullOrWhiteSpace(req.Description) ? null : req.Description.Trim(),
            semester = string.IsNullOrWhiteSpace(req.Semester) ? null : req.Semester.Trim(),
            year = string.IsNullOrWhiteSpace(req.AcademicYear) ? null : req.AcademicYear.Trim(),
            price = req.PriceLkr,
            status
        });

        return Ok(new { id, courseCode = code });
    }

    [HttpGet("{courseId:int}")]
    public async Task<IActionResult> Detail(int courseId)
    {
        if (!await CanAccessCourseAsync(courseId)) return Forbid();

        await using var conn = await db.OpenConnectionAsync();
        var course = await conn.QuerySingleOrDefaultAsync<CourseHeaderRow>("""
            SELECT c.id, c.course_code, c.title, c.description, s.name AS subject_name,
                   c.lecturer_id, u.full_name AS lecturer_name, c.semester, c.academic_year,
                   c.price_lkr, c.status
            FROM courses c
            JOIN subjects s ON s.id = c.subject_id
            JOIN users u ON u.id = c.lecturer_id
            WHERE c.id = @courseId
            """, new { courseId });

        if (course is null) return NotFound(new { error = "Course not found." });

        var topics = (await conn.QueryAsync<TopicDto>(
            "SELECT id, name, description, order_no FROM course_topics WHERE course_id = @courseId ORDER BY order_no, id",
            new { courseId })).ToList();

        var contents = (await conn.QueryAsync<CourseContentDto>("""
            SELECT cc.id, cc.course_id, cc.topic_id, ct.name AS topic_name,
                   cc.item_type, cc.platform, cc.title, cc.description, cc.url, cc.file_name,
                   cc.scheduled_at, cc.created_at
            FROM course_contents cc
            LEFT JOIN course_topics ct ON ct.id = cc.topic_id
            WHERE cc.course_id = @courseId
            ORDER BY cc.created_at DESC, cc.id DESC
            """, new { courseId })).ToList();

        var quizzes = (await conn.QueryAsync<CourseQuizSummaryDto>("""
            SELECT q.id, q.course_id, q.topic_id, q.title, q.description, q.time_limit_minutes, q.is_published,
                   count(qq.id)::int AS question_count, q.created_at
            FROM course_quizzes q
            LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id
            WHERE q.course_id = @courseId
            GROUP BY q.id
            ORDER BY q.created_at DESC, q.id DESC
            """, new { courseId })).ToList();

        return Ok(new CourseDetailDto(
            course.Id, course.CourseCode, course.Title, course.Description, course.SubjectName,
            course.LecturerId, course.LecturerName, course.Semester, course.AcademicYear,
            course.PriceLkr, course.Status, topics, contents, quizzes));
    }

    [HttpPost("{courseId:int}/topics")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> AddTopic(int courseId, [FromBody] CreateTopicRequest req)
    {
        if (!await CanManageCourseAsync(courseId)) return Forbid();

        await using var conn = await db.OpenConnectionAsync();
        var nextOrder = await conn.ExecuteScalarAsync<int>(
            "SELECT COALESCE(MAX(order_no), 0) + 1 FROM course_topics WHERE course_id = @courseId", new { courseId });

        var id = await conn.ExecuteScalarAsync<int>("""
            INSERT INTO course_topics (course_id, name, description, order_no)
            VALUES (@courseId, @name, @desc, @nextOrder)
            RETURNING id
            """, new
        {
            courseId,
            name = req.Name.Trim(),
            desc = string.IsNullOrWhiteSpace(req.Description) ? null : req.Description.Trim(),
            nextOrder
        });

        return Ok(new TopicDto(id, req.Name.Trim(), req.Description?.Trim(), nextOrder));
    }

    [HttpPost("{courseId:int}/contents")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    [RequestSizeLimit(MaxMaterialBytes + 1024 * 1024)]
    public async Task<IActionResult> AddContent(
        int courseId,
        [FromForm] string itemType,
        [FromForm] string? platform,
        [FromForm] string title,
        [FromForm] string? description,
        [FromForm] string? url,
        [FromForm] int? topicId,
        [FromForm] DateTime? scheduledAt,
        IFormFile? file,
        CancellationToken ct)
    {
        if (!await CanManageCourseAsync(courseId)) return Forbid();

        var type = (itemType ?? "").Trim().ToUpperInvariant();
        if (type is not ("MATERIAL" or "LIVE_CLASS" or "RECORDING"))
            return BadRequest(new { error = "Item type must be MATERIAL, LIVE_CLASS, or RECORDING." });

        var cleanPlatform = string.IsNullOrWhiteSpace(platform) ? null : platform.Trim().ToUpperInvariant();
        if (type == "LIVE_CLASS")
        {
            cleanPlatform ??= "ZOOM";
            if (cleanPlatform is not ("ZOOM" or "GOOGLE_MEET" or "TEAMS" or "YOUTUBE_LIVE" or "OTHER"))
                return BadRequest(new { error = "Live class platform must be ZOOM, GOOGLE_MEET, TEAMS, YOUTUBE_LIVE, or OTHER." });
        }
        else if (type == "RECORDING")
        {
            cleanPlatform ??= "YOUTUBE";
            if (cleanPlatform is not ("YOUTUBE" or "GOOGLE_DRIVE" or "OTHER"))
                return BadRequest(new { error = "Recording platform must be YOUTUBE, GOOGLE_DRIVE, or OTHER." });
        }
        else
        {
            cleanPlatform = null;
        }

        var cleanTitle = (title ?? "").Trim();
        if (cleanTitle.Length < 2) return BadRequest(new { error = "Title is required." });

        var cleanUrl = string.IsNullOrWhiteSpace(url) ? null : url.Trim();
        if (type is "LIVE_CLASS" or "RECORDING" && cleanUrl is null)
            return BadRequest(new { error = "Please provide a valid URL for the live class or recording." });

        if (type == "MATERIAL" && cleanUrl is null && (file is null || file.Length == 0))
            return BadRequest(new { error = "Provide either a material URL or upload a file." });

        string? fileName = null;
        string? storageKey = null;
        string? contentType = null;

        if (file is { Length: > 0 })
        {
            if (file.Length > MaxMaterialBytes)
                return BadRequest(new { error = "Material file must be 20 MB or smaller." });
            var ext = Path.GetExtension(file.FileName);
            if (string.IsNullOrEmpty(ext) || !AllowedMaterialExts.Contains(ext))
                return BadRequest(new { error = "Unsupported material file type." });

            storageKey = $"{Guid.NewGuid():N}{ext.ToLowerInvariant()}";
            var path = Path.Combine(GetMaterialDir(), storageKey);
            await using (var fs = System.IO.File.Create(path))
            {
                await file.CopyToAsync(fs, ct);
            }
            fileName = Regex.Replace(Path.GetFileName(file.FileName), @"[^\w.\- ]+", "_");
            contentType = string.IsNullOrWhiteSpace(file.ContentType) ? "application/octet-stream" : file.ContentType;
        }

        await using var conn = await db.OpenConnectionAsync();
        var id = await conn.ExecuteScalarAsync<int>("""
            INSERT INTO course_contents (
                course_id, topic_id, item_type, platform, title, description, url,
                file_name, file_storage_key, file_content_type, scheduled_at, created_by)
            VALUES (
                @courseId, @topicId, @type, @cleanPlatform, @cleanTitle, @desc, @cleanUrl,
                @fileName, @storageKey, @contentType, @scheduledAt, @me)
            RETURNING id
            """, new
        {
            courseId,
            topicId = topicId is > 0 ? topicId : null,
            type,
            cleanPlatform,
            cleanTitle,
            desc = string.IsNullOrWhiteSpace(description) ? null : description.Trim(),
            cleanUrl,
            fileName,
            storageKey,
            contentType,
            scheduledAt = scheduledAt?.ToUniversalTime(),
            me = User.GetUserId()
        });

        return Ok(new { id });
    }

    [HttpGet("{courseId:int}/contents/{contentId:int}/file")]
    public async Task<IActionResult> DownloadMaterial(int courseId, int contentId)
    {
        if (!await CanAccessCourseAsync(courseId)) return Forbid();

        await using var conn = await db.OpenConnectionAsync();
        var row = await conn.QuerySingleOrDefaultAsync<(string? FileName, string? FileStorageKey, string? FileContentType)>(
            "SELECT file_name, file_storage_key, file_content_type FROM course_contents WHERE id = @contentId AND course_id = @courseId",
            new { contentId, courseId });

        if (row.FileStorageKey is null) return NotFound(new { error = "Material file not found." });
        var path = Path.Combine(GetMaterialDir(), Path.GetFileName(row.FileStorageKey));
        if (!System.IO.File.Exists(path)) return NotFound(new { error = "File missing on server." });

        return PhysicalFile(path, row.FileContentType ?? "application/octet-stream", row.FileName ?? "material");
    }

    [HttpDelete("{courseId:int}/contents/{contentId:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> DeleteContent(int courseId, int contentId)
    {
        if (!await CanManageCourseAsync(courseId)) return Forbid();

        await using var conn = await db.OpenConnectionAsync();
        var key = await conn.ExecuteScalarAsync<string?>(
            "DELETE FROM course_contents WHERE id = @contentId AND course_id = @courseId RETURNING file_storage_key",
            new { contentId, courseId });

        if (key is not null)
        {
            var path = Path.Combine(GetMaterialDir(), Path.GetFileName(key));
            if (System.IO.File.Exists(path)) System.IO.File.Delete(path);
        }

        return NoContent();
    }

    [HttpPost("{courseId:int}/quizzes")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> CreateQuiz(int courseId, [FromBody] CreateQuizRequest req)
    {
        if (!await CanManageCourseAsync(courseId)) return Forbid();

        foreach (var q in req.Questions)
        {
            var opt = q.CorrectOption.Trim().ToUpperInvariant();
            if (opt is not ("A" or "B" or "C" or "D"))
                return BadRequest(new { error = "Each question's correctOption must be A, B, C, or D." });
        }

        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();

        var quizId = await conn.ExecuteScalarAsync<int>("""
            INSERT INTO course_quizzes (course_id, topic_id, title, description, time_limit_minutes, created_by)
            VALUES (@courseId, @topicId, @title, @desc, @timeLimit, @me)
            RETURNING id
            """, new
        {
            courseId,
            topicId = req.TopicId is > 0 ? req.TopicId : null,
            title = req.Title.Trim(),
            desc = string.IsNullOrWhiteSpace(req.Description) ? null : req.Description.Trim(),
            timeLimit = req.TimeLimitMinutes,
            me = User.GetUserId()
        }, tx);

        for (var i = 0; i < req.Questions.Count; i++)
        {
            var q = req.Questions[i];
            await conn.ExecuteAsync("""
                INSERT INTO quiz_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option, order_no)
                VALUES (@quizId, @text, @a, @b, @c, @d, @correct, @orderNo)
                """, new
            {
                quizId,
                text = q.QuestionText.Trim(),
                a = q.OptionA.Trim(),
                b = q.OptionB.Trim(),
                c = q.OptionC.Trim(),
                d = q.OptionD.Trim(),
                correct = q.CorrectOption.Trim().ToUpperInvariant(),
                orderNo = i + 1
            }, tx);
        }

        await tx.CommitAsync();
        return Ok(new { id = quizId });
    }

    [HttpGet("{courseId:int}/quizzes/{quizId:int}")]
    public async Task<IActionResult> GetQuiz(int courseId, int quizId)
    {
        if (!await CanAccessCourseAsync(courseId)) return Forbid();

        await using var conn = await db.OpenConnectionAsync();
        var quiz = await conn.QuerySingleOrDefaultAsync<(int Id, int CourseId, string Title, string? Description, int TimeLimitMinutes)>(
            "SELECT id, course_id, title, description, time_limit_minutes FROM course_quizzes WHERE id = @quizId AND course_id = @courseId",
            new { quizId, courseId });

        if (quiz == default) return NotFound(new { error = "Quiz not found." });

        var includeAnswers = User.IsInRole(Roles.Admin) || User.IsInRole(Roles.Lecturer);
        var questions = (await conn.QueryAsync<QuizQuestionDto>("""
            SELECT id, question_text, option_a, option_b, option_c, option_d,
                   CASE WHEN @includeAnswers THEN correct_option ELSE NULL END AS correct_option
            FROM quiz_questions
            WHERE quiz_id = @quizId
            ORDER BY order_no, id
            """, new { quizId, includeAnswers })).ToList();

        var attempts = User.IsInRole(Roles.Student)
            ? (await conn.QueryAsync<QuizAttemptDto>("""
                SELECT id, score, total_questions, submitted_at
                FROM quiz_attempts
                WHERE quiz_id = @quizId AND student_id = @me
                ORDER BY submitted_at DESC
                LIMIT 10
                """, new { quizId, me = User.GetUserId() })).ToList()
            : [];

        return Ok(new QuizDetailDto(quiz.Id, quiz.CourseId, quiz.Title, quiz.Description, quiz.TimeLimitMinutes, questions, attempts));
    }

    [HttpPost("{courseId:int}/quizzes/{quizId:int}/attempt")]
    [Authorize(Roles = Roles.Student)]
    public async Task<IActionResult> SubmitQuizAttempt(int courseId, int quizId, [FromBody] SubmitQuizAttemptRequest req)
    {
        var me = User.GetUserId();
        if (!await access.IsEnrolledAsync(courseId, me)) return Forbid();

        await using var conn = await db.OpenConnectionAsync();
        var questions = (await conn.QueryAsync<(int Id, string CorrectOption)>(
            """
            SELECT qq.id, qq.correct_option
            FROM quiz_questions qq
            JOIN course_quizzes cq ON cq.id = qq.quiz_id
            WHERE qq.quiz_id = @quizId AND cq.course_id = @courseId
            """,
            new { quizId, courseId })).ToList();

        if (questions.Count == 0) return NotFound(new { error = "Quiz has no questions." });

        var score = 0;
        foreach (var q in questions)
        {
            if (req.Answers.TryGetValue(q.Id, out var chosen)
                && string.Equals(chosen?.Trim(), q.CorrectOption.Trim(), StringComparison.OrdinalIgnoreCase))
            {
                score++;
            }
        }

        var attemptId = await conn.ExecuteScalarAsync<long>("""
            INSERT INTO quiz_attempts (quiz_id, student_id, score, total_questions)
            VALUES (@quizId, @me, @score, @total)
            RETURNING id
            """, new { quizId, me, score, total = questions.Count });

        await gamification.AwardXpAsync(me, 25, "Completed a course quiz", "QUIZ", $"quiz:{quizId}");

        return Ok(new { attemptId, score, totalQuestions = questions.Count });
    }

    [HttpDelete("{courseId:int}/quizzes/{quizId:int}")]
    [Authorize(Roles = Roles.LecturerOrAdmin)]
    public async Task<IActionResult> DeleteQuiz(int courseId, int quizId)
    {
        if (!await CanManageCourseAsync(courseId)) return Forbid();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync("DELETE FROM course_quizzes WHERE id = @quizId AND course_id = @courseId", new { quizId, courseId });
        return NoContent();
    }

    private async Task<bool> CanManageCourseAsync(int courseId) =>
        User.IsInRole(Roles.Admin) || (User.IsInRole(Roles.Lecturer) && await access.IsCourseLecturerAsync(courseId, User.GetUserId()));

    private async Task<bool> CanAccessCourseAsync(int courseId) =>
        User.IsInRole(Roles.Admin)
        || (User.IsInRole(Roles.Lecturer) && await access.IsCourseLecturerAsync(courseId, User.GetUserId()))
        || (User.IsInRole(Roles.Student) && await access.IsEnrolledAsync(courseId, User.GetUserId()));

    private sealed class CourseHeaderRow
    {
        public int Id { get; init; }
        public string CourseCode { get; init; } = "";
        public string Title { get; init; } = "";
        public string? Description { get; init; }
        public string SubjectName { get; init; } = "";
        public int LecturerId { get; init; }
        public string LecturerName { get; init; } = "";
        public string? Semester { get; init; }
        public string? AcademicYear { get; init; }
        public decimal PriceLkr { get; init; }
        public string Status { get; init; } = "";
    }
}
