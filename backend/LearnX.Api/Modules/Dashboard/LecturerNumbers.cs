namespace LearnX.Api.Modules.Dashboard;

/// <summary>All counts for the lecturer home page, only from the lecturer's own courses.</summary>
public sealed class LecturerNumbers
{
    public int Courses { get; init; }
    public int Students { get; init; }
    public int NewStudents { get; init; }
    public int ToMark { get; init; }
    public int Marked { get; init; }
    public int ToRelease { get; init; }
    public decimal? Average { get; init; }
    public int DraftQuestions { get; init; }
    public int ExamsToday { get; init; }

    /// <summary>
    /// "mine" = the lecturer's courses. "written" = written answers of finished exams that are not released yet
    /// (these are the answers a lecturer has to mark by hand).
    /// </summary>
    public static Task<LecturerNumbers> LoadAsync(NpgsqlConnection conn, int me) =>
        conn.QuerySingleAsync<LecturerNumbers>(
            $"""
            WITH mine AS (SELECT id FROM courses WHERE lecturer_id = @me AND status <> 'ARCHIVED'),
            written AS (
                SELECT aa.marks_awarded FROM attempt_answers aa
                JOIN exam_attempts a ON a.id = aa.attempt_id AND a.status <> 'IN_PROGRESS'
                JOIN exams e ON e.id = a.exam_id AND e.course_id IN (SELECT id FROM mine)
                JOIN questions q ON q.id = aa.question_id
                  AND q.question_type IN ('SHORT_ANSWER', 'STRUCTURED', 'ESSAY')
                LEFT JOIN results r ON r.attempt_id = a.id
                WHERE r.status IS DISTINCT FROM 'RELEASED'),
            my_students AS (
                SELECT student_id, enrolled_at FROM enrollments
                WHERE status = 'ACTIVE' AND course_id IN (SELECT id FROM mine))
            SELECT (SELECT count(*)::int FROM mine) AS courses,
                   (SELECT count(DISTINCT student_id)::int FROM my_students) AS students,
                   (SELECT count(DISTINCT student_id)::int FROM my_students
                     WHERE enrolled_at > now() - interval '7 days') AS new_students,
                   (SELECT count(*)::int FROM written WHERE marks_awarded IS NULL) AS to_mark,
                   (SELECT count(*)::int FROM written WHERE marks_awarded IS NOT NULL) AS marked,
                   (SELECT count(*)::int FROM results r
                     JOIN exam_attempts a ON a.id = r.attempt_id JOIN exams e ON e.id = a.exam_id
                     WHERE r.status IN ('DRAFT', 'VERIFIED')
                       AND e.course_id IN (SELECT id FROM mine)) AS to_release,
                   (SELECT round(avg(percentage), 1) FROM v_exam_results
                     WHERE course_id IN (SELECT id FROM mine)) AS average,
                   (SELECT count(*)::int FROM questions
                     WHERE status = 'DRAFT' AND course_id IN (SELECT id FROM mine)) AS draft_questions,
                   (SELECT count(*)::int FROM exams
                     WHERE status = 'SCHEDULED' AND course_id IN (SELECT id FROM mine)
                       AND (starts_at AT TIME ZONE 'Asia/Colombo')::date = {SriLankaTime.Today}) AS exams_today
            """,
            new { me }
        );
}
