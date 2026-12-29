namespace LearnX.Api.Modules.Assessment;

/// <summary>One exam, as read from the database.</summary>
public sealed class ExamRow
{
    public int Id { get; init; }
    public int CourseId { get; init; }
    public string CourseTitle { get; init; } = "";
    public int LecturerId { get; init; }
    public string Title { get; init; } = "";
    public string? Description { get; init; }
    public string? Instructions { get; init; }
    public string ExamType { get; init; } = "";
    public int DurationMinutes { get; init; }
    public int AllowedAttempts { get; init; }
    public bool ShuffleQuestions { get; init; }
    public bool ShuffleOptions { get; init; }
    public bool AllowHandwrittenUpload { get; init; }
    public decimal? PassPercentage { get; init; }
    public DateTime? StartsAt { get; init; }
    public DateTime? EndsAt { get; init; }
    public string Status { get; init; } = "";
    public string? CancelReason { get; init; }
    public int QuestionCount { get; init; }
    public decimal TotalMarks { get; init; }
    public int[] TopicIds { get; init; } = [];
    public DateTime CreatedAt { get; init; }
    public string? Phase => AssessmentRules.Phase(Status, StartsAt, EndsAt, DateTime.UtcNow);

    /// <summary>Distinct enrolled students who have submitted at least one attempt for this exam.</summary>
    public int SubmittedStudentCount { get; init; }

    /// <summary>Students currently eligible to sit the exam through an active course enrolment.</summary>
    public int EligibleStudentCount { get; init; }

    /// <summary>Submitted attempts with at least one answer that still needs lecturer marking.</summary>
    public int PendingMarkingAttemptCount { get; init; }

    /// <summary>Results still in DRAFT or VERIFIED and not yet released to students.</summary>
    public int UnreleasedResultCount { get; init; }

    /// <summary>Results that have reached the RELEASED stage.</summary>
    public int ReleasedResultCount { get; init; }
}

/// <summary>Overview totals for the lecturer's selected course scope.</summary>
public sealed class ExamOverviewSummary
{
    public int Scheduled { get; init; }
    public int Completed { get; init; }
    public int Drafts { get; init; }
    public int CompletedAwaitingReview { get; init; }
    public string? NextScheduledTitle { get; init; }
    public DateTime? NextScheduledAt { get; init; }
}

/// <summary>A page of exam rows plus totals that do not change with row filters.</summary>
public sealed record ExamOverviewData(
    IReadOnlyList<ExamRow> Items,
    int Total,
    ExamOverviewSummary Summary
);
