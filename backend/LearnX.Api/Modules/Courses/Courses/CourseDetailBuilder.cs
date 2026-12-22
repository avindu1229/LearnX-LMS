namespace LearnX.Api.Modules.Courses;

/// <summary>Builds the full course answer (course + topics + my enrolment), used after every course action.</summary>
public sealed class CourseDetailBuilder(TopicStore topicStore, CourseStore courseStore, NpgsqlDataSource db)
{
    /// <summary>Puts the course page together: the course, its topics and what this user may do.</summary>
    public async Task<CourseDetail> DetailAsync(CourseRow c, int me, string role)
    {
        var topics = await topicStore.TopicsAsync(c.Id, role == Roles.Student);
        var enrollment = role == Roles.Student ? await courseStore.EnrollmentStatusAsync(c.Id, me) : null;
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

    /// <summary>True when this user is an approved lecturer with an active account.</summary>
    public async Task<bool> IsActiveLecturerAsync(int id)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS (SELECT 1 FROM users u JOIN lecturer_profiles lp ON lp.user_id = u.id
                           WHERE u.id = @id AND u.role = 'lecturer' AND u.status = 'ACTIVE'
                             AND lp.approval_status = 'APPROVED')
            """,
            new { id }
        );
    }
}
