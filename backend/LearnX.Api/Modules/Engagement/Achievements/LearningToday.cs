namespace LearnX.Api.Modules.Engagement;

/// <summary>Today's date in Sri Lanka, as SQL.</summary>
public static class LearningToday
{
    /// <summary>SQL for today's date in Sri Lanka.</summary>
    public const string Today = "(now() AT TIME ZONE 'Asia/Colombo')::date";
}
