using System.Security.Claims;
using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Finds an exam or attempt only if it is from this lecturer's own course.</summary>
public sealed class LecturerExamAccess(
    AssessmentStore assessmentStore, CourseAccess access, AttemptCloser attemptCloser
)
{
    /// <summary>The exam, but only if it belongs to this lecturer.</summary>
    public async Task<ExamRow?> OwnExamAsync(int examId, ClaimsPrincipal user)
    {
        var exam = await assessmentStore.ExamAsync(examId);
        return exam is not null && await access.IsCourseLecturerAsync(exam.CourseId, user.GetUserId()) ? exam : null;
    }

    /// <summary>The attempt, but only if its exam belongs to this lecturer.</summary>
    public async Task<(AttemptRow? Attempt, ExamRow? Exam)> OwnAttemptAsync(int attemptId, ClaimsPrincipal user)
    {
        var attempt = await assessmentStore.AttemptAsync(attemptId);
        if (attempt is null)
            return (null, null);
        var exam = await OwnExamAsync(attempt.ExamId, user);
        if (exam is null)
            return (null, null);
        return (await attemptCloser.RefreshAsync(attempt), exam);
    }
}
