namespace LearnX.Api.Modules.Teacher;

public record TeacherCourse(int Id, string Title, string Subject, string Level, string Status, decimal Price, long Students, long PendingRequests);
public record TeacherStudent(int Id, string FullName, string Email, string Courses, DateTimeOffset EnrolledSince);
public record EnrolmentRequest(int Id, string StudentName, string StudentEmail, int CourseId, string CourseTitle, DateTimeOffset RequestedAt);
public record TeacherActivity(string Text, DateTimeOffset At);
public record TeacherDashboard(long TotalCourses, long TotalStudents, long PendingEnrolments, List<TeacherCourse> Courses, List<TeacherActivity> RecentActivities);
