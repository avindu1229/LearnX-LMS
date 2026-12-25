namespace LearnX.Api.Modules.Analytics;

/// <summary>All marks of a student in one list: quizzes, papers, practice, question bank and challenges.</summary>
public sealed class StudentMarks(NpgsqlDataSource db)
{
    /// <summary>
    /// The newest 50 marks of each kind and course, the oldest first. Exam marks are only here after the lecturer releases them.
    /// All questions of one practice set are checked at the same moment, so that time keeps a set together.
    /// </summary>
    public async Task<List<MarkRow>> AllAsync(int studentId, int? courseId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<MarkRow>(
            """
            WITH marks AS (
                SELECT CASE WHEN r.exam_type = 'QUIZ' THEN 'QUIZ' ELSE 'PAPER' END AS kind,
                    r.exam_title::text AS title, r.course_id, r.percentage, r.released_at AS date
                FROM v_exam_results r WHERE r.student_id = @studentId
                UNION ALL
                SELECT 'PRACTICE', t.name, p.course_id,
                    100.0 * count(*) FILTER (WHERE p.is_correct) / count(*), p.checked_at
                FROM v_practice_outcomes p JOIN course_topics t ON t.id = p.topic_id
                WHERE p.student_id = @studentId GROUP BY t.id, t.name, p.course_id, p.checked_at
                UNION ALL
                SELECT 'QUESTION_BANK', t.name, t.course_id, 100.0 * b.score / b.total, b.done_at
                FROM question_bank_results b JOIN course_topics t ON t.id = b.topic_id
                WHERE b.student_id = @studentId
                UNION ALL
                SELECT 'CHALLENGE', t.name, ch.course_id, 100.0 * r.score / r.total, r.done_at
                FROM challenge_results r JOIN topic_challenges ch ON ch.id = r.challenge_id
                JOIN course_topics t ON t.id = ch.topic_id
                WHERE r.student_id = @studentId),
            numbered AS (SELECT *, row_number() OVER (PARTITION BY kind, course_id ORDER BY date DESC) AS place FROM marks)
            SELECT m.kind, m.title, m.course_id, c.title AS course_title, round(m.percentage, 1) AS percentage, m.date
            FROM numbered m JOIN courses c ON c.id = m.course_id
            WHERE m.place <= 50 AND (@courseId::int IS NULL OR m.course_id = @courseId)
              AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = @studentId
                  AND e.course_id = m.course_id AND e.status = 'ACTIVE')
            ORDER BY m.date
            """,
            new { studentId, courseId }
        );
        return rows.AsList();
    }

    /// <summary>Saves one score of the question bank. Every try is kept, so the student sees the progress.</summary>
    public async Task SaveBankResultAsync(int studentId, int topicId, PaperResult result)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            INSERT INTO question_bank_results (student_id, topic_id, score, total)
            VALUES (@studentId, @topicId, @Score, @Total)
            """,
            new { studentId, topicId, result.Score, result.Total }
        );
    }
}

/// <summary>One mark. Kind is QUIZ, PAPER, PRACTICE, QUESTION_BANK or CHALLENGE.</summary>
public sealed class MarkRow
{
    public string Kind { get; init; } = "";
    public string Title { get; init; } = "";
    public int CourseId { get; init; }
    public string CourseTitle { get; init; } = "";
    public decimal Percentage { get; init; }
    public DateTime Date { get; init; }
}
