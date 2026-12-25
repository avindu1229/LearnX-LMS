using LearnX.Api.Modules.Engagement;

namespace LearnX.Api.Modules.Analytics;

/// <summary>Reads and saves the challenges that students send to their class.</summary>
public sealed class ChallengeStore(NpgsqlDataSource db)
{
    /// <summary>
    /// Challenges from classmates that this student may open: the new ones first, then the ones that are done.
    /// Choose one topic, or one challenge, or leave both empty.
    /// </summary>
    public async Task<List<ChallengeDto>> ForStudentAsync(int studentId, int? topicId = null, int? id = null)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<ChallengeRow>(
            """
            SELECT ch.id, ch.topic_id, t.name AS topic_name, c.title AS course_title, u.full_name AS from_name, ch.created_at,
                n.questions, (SELECT count(*)::int FROM challenge_results r WHERE r.challenge_id = ch.id) AS done_by,
                mine.score AS my_score, mine.total AS my_total
            FROM topic_challenges ch
            JOIN course_topics t ON t.id = ch.topic_id
            JOIN courses c ON c.id = ch.course_id
            JOIN users u ON u.id = ch.created_by
            CROSS JOIN LATERAL (SELECT count(*)::int AS questions FROM challenge_questions cq
                JOIN v_bank_questions q ON q.id = cq.question_id WHERE cq.challenge_id = ch.id) n
            LEFT JOIN challenge_results mine ON mine.challenge_id = ch.id AND mine.student_id = @studentId
            WHERE (@topicId::int IS NULL OR ch.topic_id = @topicId) AND (@id::int IS NULL OR ch.id = @id)
              AND ch.created_by <> @studentId AND n.questions > 0 AND can_open_topic(@studentId, ch.topic_id)
            ORDER BY (mine.score IS NOT NULL), ch.created_at DESC LIMIT 10
            """,
            new { studentId, topicId, id }
        );
        return rows.Select(r => new ChallengeDto(
            r.Id, r.TopicId, r.TopicName, r.CourseTitle, EngagementRules.DisplayName(r.FromName), r.CreatedAt,
            r.Questions, r.DoneBy, r.MyScore, r.MyTotal
        )).ToList();
    }

    /// <summary>
    /// Makes a challenge with 5 random questions of the topic. Null when this student sent one
    /// about the topic in the last 24 hours, or when the topic has no questions.
    /// </summary>
    public async Task<int?> CreateAsync(int studentId, int topicId)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        // Two clicks at the same moment wait for each other here.
        await conn.ExecuteAsync("SELECT 1 FROM users WHERE id = @studentId FOR UPDATE", new { studentId }, tx);
        var id = await conn.ExecuteScalarAsync<int?>(
            """
            INSERT INTO topic_challenges (course_id, topic_id, created_by)
            SELECT t.course_id, t.id, @studentId FROM course_topics t
            WHERE t.id = @topicId AND EXISTS (SELECT 1 FROM v_bank_questions q WHERE q.topic_id = t.id)
              AND NOT EXISTS (SELECT 1 FROM topic_challenges ch WHERE ch.created_by = @studentId
                              AND ch.topic_id = t.id AND ch.created_at > now() - interval '24 hours')
            RETURNING id
            """,
            new { studentId, topicId }, tx
        );
        if (id is not null)
            await conn.ExecuteAsync(
                """
                INSERT INTO challenge_questions (challenge_id, question_id, order_no)
                SELECT @id, q.id, row_number() OVER () FROM
                    (SELECT id FROM v_bank_questions WHERE topic_id = @topicId ORDER BY random() LIMIT 5) q
                """,
                new { id, topicId }, tx
            );
        await tx.CommitAsync();
        return id;
    }

    /// <summary>Saves the score. Only a better score replaces the old one.</summary>
    public async Task SaveResultAsync(int challengeId, int studentId, PaperResult result)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            INSERT INTO challenge_results (challenge_id, student_id, score, total)
            VALUES (@challengeId, @studentId, @Score, @Total)
            ON CONFLICT (challenge_id, student_id) DO UPDATE
                SET score = excluded.score, total = excluded.total, done_at = now()
                WHERE excluded.score > challenge_results.score
            """,
            new { challengeId, studentId, result.Score, result.Total }
        );
    }
}
