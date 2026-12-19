using Dapper;
using LearnX.Api.Common.Notifications;
using Npgsql;

namespace LearnX.Api.Modules.Engagement;

public sealed record BadgeDto(
    string Code,
    string Name,
    string Description,
    string Icon,
    int XpReward,
    string CriteriaType,
    int CriteriaValue,
    bool Earned,
    DateTime? EarnedAt);

public sealed record XpTransactionDto(
    long Id,
    int Amount,
    string Reason,
    string Source,
    DateTime CreatedAt);

public sealed record GamificationSummary(
    int Xp,
    int Level,
    int LevelStartXp,
    int NextLevelXp,
    int CurrentStreak,
    int LongestStreak,
    string? LastActivityDate,
    bool CheckedInToday,
    IReadOnlyList<BadgeDto> Badges,
    IReadOnlyList<XpTransactionDto> RecentActivity);

public sealed record CheckInResult(
    bool AlreadyCheckedIn,
    int XpEarned,
    IReadOnlyList<BadgeDto> NewlyEarnedBadges,
    GamificationSummary Summary);

public sealed record LeaderboardEntry(
    int Rank,
    int UserId,
    string FullName,
    int Xp,
    int Level,
    int CurrentStreak,
    bool IsCurrentUser);

public sealed record LeaderboardResponse(
    IReadOnlyList<LeaderboardEntry> Entries,
    LeaderboardEntry? CurrentUser);

public interface IGamificationService
{
    Task<GamificationSummary> GetSummaryAsync(int userId);
    Task<CheckInResult> DailyCheckInAsync(int userId);
    Task<bool> AwardXpAsync(int userId, int amount, string reason, string source, string? referenceKey = null);
    Task<LeaderboardResponse> GetLeaderboardAsync(int currentUserId, int limit = 20);
}

public sealed class GamificationService(NpgsqlDataSource db, INotificationService notifications) : IGamificationService
{
    public const int XpPerLevel = 250;
    private const int BaseCheckInXp = 20;

    private sealed class ProfileRow
    {
        public int Xp { get; init; }
        public int Level { get; init; }
        public int CurrentStreak { get; init; }
        public int LongestStreak { get; init; }
        public string? LastActivityDate { get; init; }
    }

    private sealed class BadgeRow
    {
        public string Code { get; init; } = "";
        public string Name { get; init; } = "";
        public string Description { get; init; } = "";
        public string Icon { get; init; } = "";
        public int XpReward { get; init; }
        public string CriteriaType { get; init; } = "";
        public int CriteriaValue { get; init; }
        public DateTime? EarnedAt { get; init; }
    }

    private sealed class LeaderboardRow
    {
        public int Rank { get; init; }
        public int UserId { get; init; }
        public string FullName { get; init; } = "";
        public int Xp { get; init; }
        public int Level { get; init; }
        public int CurrentStreak { get; init; }
    }

    public static int ComputeLevel(int xp) => Math.Max(1, 1 + xp / XpPerLevel);

    public async Task<GamificationSummary> GetSummaryAsync(int userId)
    {
        await using var conn = await db.OpenConnectionAsync();
        await EnsureProfileAsync(conn, userId);

        var profile = await LoadProfileAsync(conn, userId);
        var badges = await LoadBadgesAsync(conn, userId);
        var activity = (await conn.QueryAsync<XpTransactionDto>("""
            SELECT id, amount, reason, source, created_at
            FROM xp_transactions
            WHERE user_id = @userId
            ORDER BY created_at DESC, id DESC
            LIMIT 15
            """, new { userId })).ToList();

        var todayStr = DateTime.UtcNow.ToString("yyyy-MM-dd");
        var levelStartXp = (profile.Level - 1) * XpPerLevel;
        var nextLevelXp = profile.Level * XpPerLevel;

        return new GamificationSummary(
            profile.Xp,
            profile.Level,
            levelStartXp,
            nextLevelXp,
            profile.CurrentStreak,
            profile.LongestStreak,
            profile.LastActivityDate,
            profile.LastActivityDate == todayStr,
            badges,
            activity);
    }

    public async Task<CheckInResult> DailyCheckInAsync(int userId)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var todayStr = today.ToString("yyyy-MM-dd");
        var yesterdayStr = today.AddDays(-1).ToString("yyyy-MM-dd");
        var refKey = $"checkin:{todayStr}";

        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();

        await EnsureProfileAsync(conn, userId, tx);
        var profile = await LoadProfileAsync(conn, userId, tx, forUpdate: true);

        if (profile.LastActivityDate == todayStr)
        {
            await tx.RollbackAsync();
            return new CheckInResult(true, 0, [], await GetSummaryAsync(userId));
        }

        var newStreak = profile.LastActivityDate == yesterdayStr ? profile.CurrentStreak + 1 : 1;
        var newLongest = Math.Max(profile.LongestStreak, newStreak);
        var streakBonus = Math.Min(newStreak - 1, 5) * 5;
        var xpEarned = BaseCheckInXp + streakBonus;

        var inserted = await InsertXpTransactionAsync(
            conn, tx, userId, xpEarned,
            streakBonus > 0 ? $"Daily study check-in ({newStreak}-day streak)" : "Daily study check-in",
            "CHECKIN", refKey);

        if (!inserted)
        {
            await tx.RollbackAsync();
            return new CheckInResult(true, 0, [], await GetSummaryAsync(userId));
        }

        var totalXp = profile.Xp + xpEarned;
        var newLevel = ComputeLevel(totalXp);

        await conn.ExecuteAsync("""
            UPDATE gamification_profiles
            SET xp = @totalXp,
                level = @newLevel,
                current_streak = @newStreak,
                longest_streak = @newLongest,
                last_activity_date = @todayStr::date,
                updated_at = now()
            WHERE user_id = @userId
            """, new { userId, totalXp, newLevel, newStreak, newLongest, todayStr }, tx);

        var newlyEarned = await EvaluateBadgesAsync(conn, tx, userId, totalXp, newStreak);
        await tx.CommitAsync();

        foreach (var badge in newlyEarned)
        {
            await notifications.NotifyAsync(
                userId,
                $"Badge unlocked: {badge.Icon} {badge.Name}",
                $"{badge.Description} (+{badge.XpReward} XP)",
                "/student/gamification");
        }

        var totalGained = xpEarned + newlyEarned.Sum(b => b.XpReward);
        return new CheckInResult(false, totalGained, newlyEarned, await GetSummaryAsync(userId));
    }

    public async Task<bool> AwardXpAsync(int userId, int amount, string reason, string source, string? referenceKey = null)
    {
        if (amount <= 0) return false;

        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();

        await EnsureProfileAsync(conn, userId, tx);
        var profile = await LoadProfileAsync(conn, userId, tx, forUpdate: true);

        var inserted = await InsertXpTransactionAsync(conn, tx, userId, amount, reason, source, referenceKey);
        if (!inserted)
        {
            await tx.RollbackAsync();
            return false;
        }

        var totalXp = profile.Xp + amount;
        var newLevel = ComputeLevel(totalXp);

        await conn.ExecuteAsync("""
            UPDATE gamification_profiles
            SET xp = @totalXp, level = @newLevel, updated_at = now()
            WHERE user_id = @userId
            """, new { userId, totalXp, newLevel }, tx);

        var newlyEarned = await EvaluateBadgesAsync(conn, tx, userId, totalXp, profile.CurrentStreak);
        await tx.CommitAsync();

        foreach (var badge in newlyEarned)
        {
            await notifications.NotifyAsync(
                userId,
                $"Badge unlocked: {badge.Icon} {badge.Name}",
                $"{badge.Description} (+{badge.XpReward} XP)",
                "/student/gamification");
        }

        return true;
    }

    public async Task<LeaderboardResponse> GetLeaderboardAsync(int currentUserId, int limit = 20)
    {
        limit = Math.Clamp(limit, 1, 50);
        await using var conn = await db.OpenConnectionAsync();

        var topRows = (await conn.QueryAsync<LeaderboardRow>("""
            SELECT ROW_NUMBER() OVER (ORDER BY COALESCE(gp.xp, 0) DESC, COALESCE(gp.current_streak, 0) DESC, u.id ASC)::int AS rank,
                   u.id AS user_id,
                   u.full_name,
                   COALESCE(gp.xp, 0) AS xp,
                   COALESCE(gp.level, 1) AS level,
                   COALESCE(gp.current_streak, 0) AS current_streak
            FROM users u
            LEFT JOIN gamification_profiles gp ON gp.user_id = u.id
            WHERE u.role = 'student' AND u.status = 'ACTIVE'
            ORDER BY rank
            LIMIT @limit
            """, new { limit })).ToList();

        var entries = topRows.Select(r => new LeaderboardEntry(
            r.Rank, r.UserId, r.FullName, r.Xp, r.Level, r.CurrentStreak, r.UserId == currentUserId)).ToList();

        var current = entries.FirstOrDefault(e => e.IsCurrentUser);
        if (current is null)
        {
            var selfRow = await conn.QuerySingleOrDefaultAsync<LeaderboardRow>("""
                WITH ranked AS (
                    SELECT ROW_NUMBER() OVER (ORDER BY COALESCE(gp.xp, 0) DESC, COALESCE(gp.current_streak, 0) DESC, u.id ASC)::int AS rank,
                           u.id AS user_id,
                           u.full_name,
                           COALESCE(gp.xp, 0) AS xp,
                           COALESCE(gp.level, 1) AS level,
                           COALESCE(gp.current_streak, 0) AS current_streak
                    FROM users u
                    LEFT JOIN gamification_profiles gp ON gp.user_id = u.id
                    WHERE u.role = 'student' AND u.status = 'ACTIVE'
                )
                SELECT * FROM ranked WHERE user_id = @currentUserId
                """, new { currentUserId });

            if (selfRow is not null)
            {
                current = new LeaderboardEntry(
                    selfRow.Rank, selfRow.UserId, selfRow.FullName, selfRow.Xp, selfRow.Level, selfRow.CurrentStreak, true);
            }
        }

        return new LeaderboardResponse(entries, current);
    }

    private static Task EnsureProfileAsync(NpgsqlConnection conn, int userId, NpgsqlTransaction? tx = null) =>
        conn.ExecuteAsync(
            "INSERT INTO gamification_profiles (user_id) VALUES (@userId) ON CONFLICT (user_id) DO NOTHING",
            new { userId }, tx);

    private static Task<ProfileRow> LoadProfileAsync(NpgsqlConnection conn, int userId, NpgsqlTransaction? tx = null, bool forUpdate = false) =>
        conn.QuerySingleAsync<ProfileRow>($"""
            SELECT xp, level, current_streak, longest_streak,
                   to_char(last_activity_date, 'YYYY-MM-DD') AS last_activity_date
            FROM gamification_profiles
            WHERE user_id = @userId
            {(forUpdate ? "FOR UPDATE" : "")}
            """, new { userId }, tx);

    private static async Task<IReadOnlyList<BadgeDto>> LoadBadgesAsync(NpgsqlConnection conn, int userId)
    {
        var rows = await conn.QueryAsync<BadgeRow>("""
            SELECT b.code, b.name, b.description, b.icon, b.xp_reward, b.criteria_type, b.criteria_value,
                   ub.earned_at
            FROM badges b
            LEFT JOIN user_badges ub ON ub.badge_code = b.code AND ub.user_id = @userId
            ORDER BY (ub.earned_at IS NULL), b.criteria_type, b.criteria_value
            """, new { userId });

        return rows.Select(r => new BadgeDto(
            r.Code, r.Name, r.Description, r.Icon, r.XpReward,
            r.CriteriaType, r.CriteriaValue, r.EarnedAt is not null, r.EarnedAt)).ToList();
    }

    private static async Task<bool> InsertXpTransactionAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int userId, int amount, string reason, string source, string? referenceKey)
    {
        var rows = await conn.ExecuteAsync("""
            INSERT INTO xp_transactions (user_id, amount, reason, source, reference_key)
            VALUES (@userId, @amount, @reason, @source, @referenceKey)
            ON CONFLICT (user_id, reference_key) WHERE reference_key IS NOT NULL DO NOTHING
            """, new { userId, amount, reason, source, referenceKey }, tx);
        return rows > 0;
    }

    private static async Task<List<BadgeDto>> EvaluateBadgesAsync(
        NpgsqlConnection conn, NpgsqlTransaction tx, int userId, int currentXp, int currentStreak)
    {
        var newlyEarned = new List<BadgeDto>();
        var runningXp = currentXp;

        // Loop once in case a badge's bonus XP unlocks an XP-threshold badge in the same check-in.
        while (true)
        {
            var candidates = (await conn.QueryAsync<BadgeRow>("""
                SELECT b.code, b.name, b.description, b.icon, b.xp_reward, b.criteria_type, b.criteria_value
                FROM badges b
                WHERE NOT EXISTS (
                    SELECT 1 FROM user_badges ub WHERE ub.user_id = @userId AND ub.badge_code = b.code
                )
                AND (
                    (b.criteria_type = 'STREAK' AND @currentStreak >= b.criteria_value)
                    OR (b.criteria_type = 'XP' AND @runningXp >= b.criteria_value)
                )
                ORDER BY b.criteria_value
                """, new { userId, currentStreak, runningXp }, tx)).ToList();

            if (candidates.Count == 0) break;

            var unlockedAny = false;
            foreach (var b in candidates)
            {
                var rows = await conn.ExecuteAsync("""
                    INSERT INTO user_badges (user_id, badge_code)
                    VALUES (@userId, @Code)
                    ON CONFLICT (user_id, badge_code) DO NOTHING
                    """, new { userId, b.Code }, tx);
                if (rows == 0) continue;

                unlockedAny = true;
                var now = DateTime.UtcNow;
                if (b.XpReward > 0)
                {
                    await InsertXpTransactionAsync(
                        conn, tx, userId, b.XpReward, $"Badge unlocked: {b.Name}", "BADGE", $"badge:{b.Code}");
                    runningXp += b.XpReward;
                }

                newlyEarned.Add(new BadgeDto(
                    b.Code, b.Name, b.Description, b.Icon, b.XpReward,
                    b.CriteriaType, b.CriteriaValue, true, now));
            }

            if (!unlockedAny) break;
        }

        if (runningXp != currentXp)
        {
            await conn.ExecuteAsync("""
                UPDATE gamification_profiles
                SET xp = @runningXp, level = @level, updated_at = now()
                WHERE user_id = @userId
                """, new { userId, runningXp, level = ComputeLevel(runningXp) }, tx);
        }

        return newlyEarned;
    }
}
