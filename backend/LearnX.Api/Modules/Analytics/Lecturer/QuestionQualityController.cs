using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Which exam questions were too hard or too easy.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.LecturerOrAdmin)]
public sealed class QuestionQualityController(CourseAccess access, NpgsqlDataSource db) : ControllerBase
{
    /// <summary>Question quality: correct rate per question. TOO_HARD under 30%, TOO_EASY over 95% (5+ attempts).</summary>
    [HttpGet("lecturer/courses/{courseId:int}/questions")]
    public async Task<IActionResult> Questions(int courseId, [FromQuery] int? examId, [FromQuery] int? topicId)
    {
        if (!await access.CanManageCourseAsync(courseId, User.GetUserId(), User.GetRole()))
            return NotFound();
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<(
            int Id, string Text, string Topic, string Type, string Difficulty, int Attempts,
            int Correct, decimal Avg
        )>(
            """
            SELECT q.id, left(q.question_text, 200), t.name, q.question_type, q.difficulty, count(*)::int,
                   count(*) FILTER (WHERE o.is_correct)::int, round(avg(o.marks_awarded), 2)
            FROM v_question_outcomes o JOIN questions q ON q.id = o.question_id
            JOIN course_topics t ON t.id = q.topic_id
            WHERE o.course_id = @courseId AND (@examId::int IS NULL OR o.exam_id = @examId)
              AND (@topicId::int IS NULL OR o.topic_id = @topicId)
            GROUP BY q.id, q.question_text, t.name, q.question_type, q.difficulty
            ORDER BY count(*) FILTER (WHERE o.is_correct)::numeric / count(*)
            """,
            new { courseId, examId, topicId }
        );
        return Ok(
            rows.Select(r =>
            {
                var rate = Math.Round(100m * r.Correct / r.Attempts, 1);
                return new
                {
                    questionId = r.Id,
                    text = r.Text,
                    topicName = r.Topic,
                    type = r.Type,
                    difficulty = r.Difficulty,
                    attempts = r.Attempts,
                    correctRate = rate,
                    averageMarks = r.Avg,
                    flag = r.Attempts >= 5
                        ? rate < 30
                            ? "TOO_HARD"
                            : rate > 95
                                ? "TOO_EASY"
                                : null
                        : null,
                };
            })
        );
    }
}
