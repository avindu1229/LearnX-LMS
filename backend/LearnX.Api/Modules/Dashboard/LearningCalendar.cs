namespace LearnX.Api.Modules.Dashboard;

/// <summary>Turns "how many activities on each day" into the shapes that the dashboard charts need.</summary>
public static class LearningCalendar
{
    /// <summary>16 weeks × 7 days (Monday first) for the heatmap. Days without activity are 0.</summary>
    public static int[][] Heatmap(Dictionary<DateOnly, int> days, DateOnly weekStart) =>
        Enumerable
            .Range(0, 16)
            .Select(week => Enumerable.Range(0, 7).Select(day => CountOn(days, weekStart, week, day)).ToArray())
            .ToArray();

    /// <summary>Column 15 is this week, column 0 is 15 weeks ago.</summary>
    private static int CountOn(Dictionary<DateOnly, int> days, DateOnly weekStart, int week, int day) =>
        days.GetValueOrDefault(weekStart.AddDays((week - 15) * 7 + day));

    /// <summary>The 7 dots of this week: did the student learn on that day?</summary>
    public static object ThisWeek(Dictionary<DateOnly, int> days, DateOnly weekStart, DateOnly today) =>
        Enumerable
            .Range(0, 7)
            .Select(i =>
            {
                var date = weekStart.AddDays(i);
                return new
                {
                    day = "MTWTFSS"[i].ToString(),
                    date,
                    done = days.ContainsKey(date),
                    today = date == today,
                };
            })
            .ToArray();

    /// <summary>Activities per day for the last 7 days (the small line chart).</summary>
    public static int[] LastSevenDays(Dictionary<DateOnly, int> days, DateOnly today) =>
        Enumerable.Range(0, 7).Select(i => days.GetValueOrDefault(today.AddDays(i - 6))).ToArray();
}
