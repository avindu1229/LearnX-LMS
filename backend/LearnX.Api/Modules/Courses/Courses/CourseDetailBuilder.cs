namespace LearnX.Api.Modules.Courses;

/// <summary>Builds the full course answer (course + topics + my enrolment), used after every course action.</summary>
public sealed class CourseDetailBuilder(TopicStore topicStore, CourseStore courseStore)
{
    /// <summary>Puts the course page together: the course, its topics and what this user may do.</summary>
    public async Task<CourseDetail> DetailAsync(CourseRow c, int me, string role)
    {
        var topics = await topicStore.TopicsAsync(c.Id, role == Roles.Student ? me : null);
        var enrollment = role == Roles.Student ? await courseStore.EnrollmentStatusAsync(c.Id, me) : null;
        return new CourseDetail(
            c.Id,
            c.CourseCode,
            c.Title,
            new SubjectRef(c.SubjectId, c.SubjectName),
            new PersonRef(c.LecturerId, c.LecturerName),
            c.Grade,
            c.Semester,
            c.AcademicYear,
            c.Status,
            c.TopicCount,
            c.StudentCount,
            c.PriceLkr,
            role == Roles.Student ? null : c.HiddenReason,
            c.Description,
            topics,
            role == Roles.Lecturer && c.LecturerId == me,
            enrollment,
            c.CreatedAt,
            c.UpdatedAt
        );
    }
}
