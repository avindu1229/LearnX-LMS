namespace LearnX.Api.Modules.Dashboard;

/// <summary>Pieces of SQL for "today" and "this week" in Sri Lanka time. The week starts on Monday.</summary>
public static class SriLankaTime
{
    /// <summary>SQL for today's date in Sri Lanka.</summary>
    public const string Today = "(now() AT TIME ZONE 'Asia/Colombo')::date";

    /// <summary>SQL for the Monday of this week in Sri Lanka.</summary>
    public const string WeekStart = "date_trunc('week', now() AT TIME ZONE 'Asia/Colombo')::date";
}
