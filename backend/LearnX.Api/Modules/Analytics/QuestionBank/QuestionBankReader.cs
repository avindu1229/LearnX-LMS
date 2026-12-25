namespace LearnX.Api.Modules.Analytics;

/// <summary>Reads the questions that a student may practise. Questions of coming exams are never in the view.</summary>
public sealed class QuestionBankReader(NpgsqlDataSource db)
{
    /// <summary>The columns of a question.</summary>
    private const string Columns =
        """
        SELECT q.id, q.question_type, q.question_text, q.options::text AS options, q.right_answer,
            q.accepted_answers::text AS accepted_answers, q.explanation
        FROM v_bank_questions q
        """;

    /// <summary>Up to 10 questions of one topic, the easy ones first.</summary>
    public async Task<List<BankQuestion>> OfTopicAsync(int topicId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<BankQuestion>(
            Columns
                + """
                 WHERE q.topic_id = @topicId
                 ORDER BY array_position(ARRAY['EASY', 'MEDIUM', 'HARD'], q.difficulty::text), q.id LIMIT 10
                """,
            new { topicId }
        );
        return rows.AsList();
    }

    /// <summary>The questions of one challenge.</summary>
    public async Task<List<BankQuestion>> OfChallengeAsync(int challengeId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var rows = await conn.QueryAsync<BankQuestion>(
            Columns
                + """
                 JOIN challenge_questions cq ON cq.question_id = q.id
                 WHERE cq.challenge_id = @challengeId ORDER BY cq.order_no
                """,
            new { challengeId }
        );
        return rows.AsList();
    }

    /// <summary>The name of a topic and its course.</summary>
    public async Task<(string TopicName, string CourseTitle)> TopicAsync(int topicId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleAsync<(string, string)>(
            "SELECT t.name, c.title FROM course_topics t JOIN courses c ON c.id = t.course_id WHERE t.id = @topicId",
            new { topicId }
        );
    }
}
