namespace LearnX.Api.Modules.Dashboard;

/// <summary>Pieces of SQL for "today" and "this week" in Sri Lanka time. The week starts on Monday.</summary>
public static class SriLankaTime
{
    public const string Today = "(now() AT TIME ZONE 'Asia/Colombo')::date";
    public const string WeekStart = "date_trunc('week', now() AT TIME ZONE 'Asia/Colombo')::date";
}
