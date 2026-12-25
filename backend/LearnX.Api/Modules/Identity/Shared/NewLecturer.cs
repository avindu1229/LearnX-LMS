namespace LearnX.Api.Modules.Identity;

/// <summary>Everything that LecturerCreator needs to make one lecturer account.</summary>
public sealed record NewLecturer
{
    // The account
    public required string FullName { get; init; }
    public required string Email { get; init; }
    public string? Phone { get; init; }
    public required string Password { get; init; }
    public required string Status { get; init; }
    public bool MustChangePassword { get; init; }

    /// <summary>The admin who made or approved the account. Null when an admin still has to check it.</summary>
    public int? ApprovedBy { get; init; }

    // The teaching details
    public required string Department { get; init; }
    public string? Workplace { get; init; }
    public string? QualificationLevel { get; init; }
    public string? Qualification { get; init; }
    public int? YearsExperience { get; init; }
    public string? AboutTeaching { get; init; }
    public string? ProfileLink { get; init; }
}
