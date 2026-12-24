using LearnX.Api.Modules.Engagement;

namespace LearnX.Api.Modules.Dashboard;

/// <summary>The newest things that happened in LearnX. Names are short ("Kasun P.") and marks are never shown.</summary>
public sealed class AdminLiveFeed(NpgsqlDataSource db)
{
    /// <summary>Takes the newest 8 of each kind, then keeps the newest 10 of all of them.</summary>
    public async Task<object> LoadAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        var live = await conn.QueryAsync<(string Kind, string Who, string What, DateTime At)>(
            """
            (SELECT 'join', full_name, 'joined LearnX as a ' || role, created_at FROM users
                ORDER BY created_at DESC LIMIT 8)
            UNION ALL
            (SELECT 'exam', u.full_name, 'submitted ' || e.title, a.submitted_at FROM exam_attempts a
                JOIN users u ON u.id = a.student_id JOIN exams e ON e.id = a.exam_id
              WHERE a.submitted_at IS NOT NULL ORDER BY a.submitted_at DESC LIMIT 8)
            UNION ALL
            (SELECT 'upload', u.full_name, 'uploaded ' || m.title, m.uploaded_at FROM course_materials m
                JOIN users u ON u.id = m.uploaded_by ORDER BY m.uploaded_at DESC LIMIT 8)
            UNION ALL
            (SELECT 'badge', u.full_name, 'earned the ' || b.name || ' badge', sb.earned_at
                FROM student_badges sb JOIN users u ON u.id = sb.student_id JOIN badges b ON b.id = sb.badge_id
              ORDER BY sb.earned_at DESC LIMIT 8)
            UNION ALL
            (SELECT 'payment', u.full_name, 'uploaded a payment slip', p.submitted_at FROM payments p
                JOIN users u ON u.id = p.student_id
              WHERE p.submitted_at IS NOT NULL ORDER BY p.submitted_at DESC LIMIT 8)
            ORDER BY 4 DESC LIMIT 10
            """
        );
        return live.Select(l => new
        {
            kind = l.Kind,
            who = EngagementRules.DisplayName(l.Who),
            what = l.What,
            at = l.At,
        });
    }
}
