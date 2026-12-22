using System.Text.Json;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Counts the exam events of every attempt.</summary>
public static class IntegrityReader
{
    /// <summary>Counts the warning signs for each attempt.</summary>
    public static async Task<Dictionary<int, IntegrityStats>> IntegrityAsync(NpgsqlConnection conn, int examId)
    {
        var attempts = (
            await conn.QueryAsync<(int Id, string Order)>(
                "SELECT id, question_order::text FROM exam_attempts WHERE exam_id = @examId",
                new { examId }
            )
        ).ToDictionary(a => a.Id, a => (JsonSerializer.Deserialize<List<int>>(a.Order) ?? []).Count);
        var evs = (
            await conn.QueryAsync<(int AttemptId, string Type, int? QuestionId, DateTime At)>(
                """
                SELECT ev.attempt_id, ev.event_type, ev.question_id, ev.server_at FROM attempt_events ev
                JOIN exam_attempts a ON a.id = ev.attempt_id WHERE a.exam_id = @examId
                """,
                new { examId }
            )
        ).ToLookup(e => e.AttemptId);
        return attempts.ToDictionary(
            a => a.Key,
            a =>
            {
                var c = IntegrityRules.CountEvents(evs[a.Key].Select(e => (e.Type, e.QuestionId, e.At)));
                var (level, reasons) = IntegrityRules.Integrity(
                    c.FocusLosses, c.AnswerChanges, c.FastAnswers, a.Value, c.Answered
                );
                return new IntegrityStats(c.FocusLosses, c.AnswerChanges, c.FastAnswers, c.LongPauses, level, reasons);
            }
        );
    }
}

/// <summary>The warning signs of one attempt. They are hints, not proof.</summary>
public sealed record IntegrityStats(
    int FocusLosses, int AnswerChanges, int FastAnswers, int LongPauses, string Level,
    List<string> Reasons
);
