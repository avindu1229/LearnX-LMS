using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Admin;

public record MonthRevenue(string Month, decimal Amount);
public record ActivityItem(string Kind, string Text, DateTimeOffset At);
public record UserBreakdown(long Students, long ActiveTeachers, long PendingTeachers, long RejectedTeachers, long Admins);

public record AdminStats(
    long TotalStudents, long TotalTeachers, long TotalCourses, long PendingTeacherApprovals,
    decimal MonthlyRevenue, long TotalEnrolments,
    List<MonthRevenue> RevenueByMonth, List<ActivityItem> RecentActivities, UserBreakdown Users);

public record StudentRow(int Id, string FullName, string Email, string? Phone, DateTimeOffset JoinedAt, long Enrolments);
public record TeacherRow(int Id, string FullName, string Email, string Status, string? Subject, string? Qualification, DateTimeOffset JoinedAt, long Courses);
public record ApprovalRow(
    int Id, int TeacherId, string FullName, string Email, string? Subject, string? Qualification,
    string Status, DateTimeOffset RequestedAt, DateTimeOffset? ReviewedAt, string? ReviewedBy, string? ReviewNote);

public class ReviewRequest
{
    [StringLength(500)] public string? Note { get; set; }
}
