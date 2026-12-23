namespace LearnX.Api.Modules.Courses;

/// <summary>
/// Ownership checks shared by every module (owner: M2). A role check alone is not enough:
/// a lecturer may only touch THEIR courses, a student only courses they are enrolled in.
///
///     if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole())) return NotFound();
///
/// For a child object (topic, material, question, exam…) first load its course id
/// (for a topic: GetCourseIdForTopicAsync), then check the course.
/// </summary>
public sealed class CourseAccess(NpgsqlDataSource db)
{
    /// <summary>True if this lecturer teaches (owns) the course.</summary>
    public async Task<bool> IsCourseLecturerAsync(int courseId, int lecturerId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM courses WHERE id = @courseId AND lecturer_id = @lecturerId)",
            new { courseId, lecturerId }
        );
    }

    /// <summary>True if the student has an ACTIVE enrolment (paid or added by admin). PENDING/CANCELLED do not count.</summary>
    public async Task<bool> IsEnrolledAsync(int courseId, int studentId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (SELECT 1 FROM enrollments WHERE course_id = @courseId AND student_id = @studentId
                AND status = 'ACTIVE')
            """,
            new { courseId, studentId }
        );
    }

    /// <summary>
    /// Who may OPEN a course: the lecturer who owns it, a student with an ACTIVE enrolment, or any admin
    /// (admins may only see a course that exists).
    /// </summary>
    public async Task<bool> CanViewCourseAsync(int courseId, int userId, string role) =>
        role switch
        {
            Roles.Admin => await CourseExistsAsync(courseId),
            Roles.Lecturer => await IsCourseLecturerAsync(courseId, userId),
            Roles.Student => await IsEnrolledAsync(courseId, userId),
            _ => false,
        };

    /// <summary>Who may CHANGE a course (topics, materials, settings): the owner lecturer or an admin.</summary>
    public async Task<bool> CanManageCourseAsync(int courseId, int userId, string role) =>
        role switch
        {
            Roles.Admin => await CourseExistsAsync(courseId),
            Roles.Lecturer => await IsCourseLecturerAsync(courseId, userId),
            _ => false,
        };

    /// <summary>
    /// For a lecturer looking at one student's data (marks, analytics): the course must be the lecturer's
    /// AND the student must be enrolled in it (ACTIVE).
    /// </summary>
    public async Task<bool> IsStudentInLecturerCourseAsync(int studentId, int lecturerId, int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (
                SELECT 1 FROM courses c
                JOIN enrollments e ON e.course_id = c.id
                WHERE c.id = @courseId AND c.lecturer_id = @lecturerId
                  AND e.student_id = @studentId AND e.status = 'ACTIVE')
            """,
            new { studentId, lecturerId, courseId }
        );
    }

    /// <summary>The course a topic belongs to, or null if the topic does not exist (answer 404 then).</summary>
    public async Task<int?> GetCourseIdForTopicAsync(int topicId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int?>(
            "SELECT course_id FROM course_topics WHERE id = @topicId",
            new { topicId }
        );
    }

    /// <summary>True when the course is in the database.</summary>
    private async Task<bool> CourseExistsAsync(int courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            "SELECT EXISTS (SELECT 1 FROM courses WHERE id = @courseId)",
            new { courseId }
        );
    }
}
