namespace LearnX.Api.Modules.Dashboard;

/// <summary>One line of the "Today" list. Kind: exam, task or ai. State: done, now or later.</summary>
public sealed record TodayItem(DateTime? At, string Title, string Meta, string Kind, string State, string Link);
