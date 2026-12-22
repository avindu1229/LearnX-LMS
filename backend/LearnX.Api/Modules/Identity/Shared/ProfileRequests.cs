using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Identity;

// What the browser sends to change a profile or an account.

/// <summary>Only these fields can be edited by the user. Role, status and approval are not here on purpose.</summary>
public sealed record UpdateProfileRequest(
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [ValidPhone] string? Phone,
    [StringLength(150)] string? Institution,
    [StringLength(150)] string? Department,
    [StringLength(200)] string? Qualification,
    [RegularExpression("^(EN|SI|BI)$", ErrorMessage = "Language must be EN, SI or BI.")]
        string? PreferredLanguage = null
);

/// <summary>The new account status, with a reason.</summary>
public sealed record ChangeStatusRequest(
    [Required, RegularExpression("^(ACTIVE|SUSPENDED|DEACTIVATED)$")] string Status,
    [StringLength(300)] string? Reason
);

/// <summary>The reason for the admin's decision.</summary>
public sealed record ReviewLecturerRequest([StringLength(300)] string? Reason);
