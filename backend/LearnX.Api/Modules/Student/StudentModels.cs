namespace LearnX.Api.Modules.Student;

/// <param name="MyStatus">null when the student has not asked to join; otherwise pending, approved or rejected.</param>
public record StudentCourse(int Id, string Title, string Subject, string Level, string Description, decimal Price, string TeacherName, string? MyStatus);
public record StudentDashboard(long EnrolledCount, long PendingCount, long AvailableCount, List<StudentCourse> EnrolledCourses);
