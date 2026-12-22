using Dapper;
using Npgsql;

namespace LearnX.Api.Modules.Assessment;

/// <summary>Reads the options of MCQ questions (used on the marking and result pages).</summary>
public static class AnswerOptions
{
    /// <summary>The MCQ options of these questions.</summary>
    public static async Task<List<OptionRow>> LoadAsync(NpgsqlConnection conn, int[] ids)
    {
        var rows = await conn.QueryAsync<OptionRow>(
            """
            SELECT id, question_id, option_text, is_correct, order_no
            FROM question_options WHERE question_id = ANY(@ids)
            """,
            new { ids }
        );
        return rows.ToList();
    }
}
