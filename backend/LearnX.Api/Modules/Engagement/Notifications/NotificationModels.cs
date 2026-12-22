using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Engagement;

// Notification data.

public sealed class NotificationRow
{
    public long Id { get; init; }
    public string Category { get; init; } = "";
    public string Title { get; init; } = "";
    public string Message { get; init; } = "";
    public string? Link { get; init; }
    public string? ReferenceType { get; init; }
    public int? ReferenceId { get; init; }
    public bool IsRead { get; init; }
    public DateTime CreatedAt { get; init; }
}

/// <summary>Which kind to mark as read. Empty means all.</summary>
public sealed record ReadAllInput(string? Category);

/// <summary>One kind of notification, on or off.</summary>
public sealed record PreferenceInput([Required] string Category, bool InAppEnabled, bool EmailEnabled);

/// <summary>All choices from the settings page.</summary>
public sealed record PreferencesInput([Required, MaxLength(20)] PreferenceInput[] Preferences);
