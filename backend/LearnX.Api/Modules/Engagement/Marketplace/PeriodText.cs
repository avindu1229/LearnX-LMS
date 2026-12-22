using System.Globalization;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Shows a month such as 2026-12 as "December 2026".</summary>
public static class PeriodText
{
    /// <summary>Turns "2026-12" into "December 2026".</summary>
    public static string PeriodLabel(string period) =>
        DateTime
            .ParseExact(period + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture)
            .ToString("MMMM yyyy", CultureInfo.InvariantCulture);
}
