namespace LearnX.Api.Common;

public static class Roles
{
    public const string Student = "student";
    public const string Teacher = "teacher";
    public const string Admin = "admin";
}

/// <summary>Values stored in the `status` columns.</summary>
public static class Statuses
{
    public const string Active = "active";
    public const string Pending = "pending";
    public const string Rejected = "rejected";
    public const string Approved = "approved";
    public const string Published = "published";
}
