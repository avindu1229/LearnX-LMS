namespace LearnX.Api.Common.Security;

/// <summary>Role names. Use them in [Authorize(Roles = Roles.Lecturer)].</summary>
public static class Roles
{
    public const string Student = "student";
    public const string Lecturer = "lecturer";
    public const string Admin = "admin";

    public const string StudentOrLecturer = Student + "," + Lecturer;
    public const string LecturerOrAdmin = Lecturer + "," + Admin;
}

/// <summary>The states an account can be in.</summary>
public static class AccountStatus
{
    public const string Pending = "PENDING";
    public const string Active = "ACTIVE";
    public const string Suspended = "SUSPENDED";
    public const string Deactivated = "DEACTIVATED";
}

/// <summary>The admin's answer to a lecturer application.</summary>
public static class ApprovalStatus
{
    public const string Pending = "PENDING";
    public const string Approved = "APPROVED";
    public const string Rejected = "REJECTED";
}
