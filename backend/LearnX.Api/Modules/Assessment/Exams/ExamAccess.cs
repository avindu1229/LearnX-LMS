using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Checks that the exam belongs to this lecturer and is still a draft.</summary>
public sealed class ExamAccess(AssessmentStore assessmentStore, CourseAccess access)
{
    /// <summary>404 if the exam is not this lecturer's; 409 if it is no longer a DRAFT.</summary>
    public async Task<IActionResult?> OwnDraftAsync(ControllerBase caller, int id)
    {
        var exam = await assessmentStore.ExamAsync(id);
        if (exam is null || !await access.IsCourseLecturerAsync(exam.CourseId, caller.User.GetUserId()))
            return caller.NotFound();
        return exam.Status == "DRAFT"
            ? null
            : caller.Error(409, "Only a draft exam can be changed. Unschedule it first.", ErrorCodes.InvalidState);
    }
}
