using LearnX.Api.Modules.Courses;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Builds one course card for the marketplace.</summary>
public static class CatalogReader
{
    /// <summary>One course of the marketplace, with its prices.</summary>
    public static async Task<object> CatalogItemAsync(NpgsqlConnection conn, int id, int? me)
    {
        var c = await conn.QuerySingleAsync(
            """
            SELECT c.id, c.course_code, c.title, c.description, c.grade, s.id AS subject_id, s.name AS subject_name,
                u.id AS lecturer_id, u.full_name AS lecturer_name,
                (SELECT count(*)::int FROM course_topics t WHERE t.course_id = c.id) AS topic_count,
                (SELECT count(*)::int FROM course_materials m WHERE m.course_id = c.id
                    AND m.status = 'PUBLISHED') AS lesson_count,
                ARRAY(SELECT k.name FROM course_packages k WHERE k.course_id = c.id ORDER BY k.id)::text[] AS classes
            FROM courses c JOIN users u ON u.id = c.lecturer_id LEFT JOIN subjects s ON s.id = c.subject_id
            WHERE c.id = @id
            """,
            new { id }
        );
        var periods = await conn.QueryAsync<(int Id, string Period, decimal Price, string[] Topics, string State)>(
            $"""
            SELECT p.id, p.period, p.price,
                ARRAY(SELECT t.name FROM course_topics t WHERE t.course_id = p.course_id AND t.period = p.period
                    ORDER BY t.order_no)::text[],
                {MonthForSale.StateSql}
            FROM course_pricing p WHERE p.course_id = @id AND p.is_active
              AND p.period >= to_char(now(), 'YYYY-MM') ORDER BY p.period
            """,
            new { id, me }
        );
        var status = "NONE";
        if (me is { } m)
            status = await conn.ExecuteScalarAsync<string>(
                """
                SELECT CASE
                  WHEN EXISTS (SELECT 1 FROM enrollments WHERE student_id = @m AND course_id = @id
                      AND status = 'ACTIVE') THEN 'ACTIVE'
                  WHEN EXISTS (SELECT 1 FROM course_registrations WHERE student_id = @m AND course_id = @id
                      AND status IN ('PENDING_PAYMENT', 'PAYMENT_SUBMITTED')) THEN 'PENDING'
                  WHEN EXISTS (SELECT 1 FROM cart_items ci JOIN course_pricing p ON p.id = ci.course_pricing_id
                      WHERE ci.student_id = @m AND p.course_id = @id) THEN 'IN_CART'
                  ELSE 'NONE' END
                """,
                new { m, id }
            ) ?? "NONE";
        return new
        {
            id = (int)c.id,
            courseCode = (string)c.course_code,
            title = (string)c.title,
            grade = (int?)c.grade,
            description = (string?)c.description,
            subject = c.subject_id is null ? null : new { id = (int)c.subject_id, name = (string)c.subject_name },
            lecturer = new PersonRef((int)c.lecturer_id, (string)c.lecturer_name),
            topicCount = (int)c.topic_count,
            lessonCount = (int)c.lesson_count,
            classes = (string[])c.classes,
            periods = periods.Select(p => new
            {
                pricingId = p.Id,
                period = p.Period,
                label = PeriodText.PeriodLabel(p.Period),
                price = p.Price,
                currency = "LKR",
                topics = p.Topics,
                state = p.State,
            }),
            myStatus = status,
        };
    }
}
