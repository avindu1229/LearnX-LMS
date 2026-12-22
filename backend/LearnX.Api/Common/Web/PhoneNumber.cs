using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;

namespace LearnX.Api.Common.Web;

/// <summary>The rules for a phone number: 0771234567, or with the country code like +94771234567.</summary>
public static partial class PhoneNumber
{
    public const string Message = "Enter a phone number like 0771234567 or +94771234567.";

    /// <summary>0 and nine digits, or + and 9 to 15 digits.</summary>
    [GeneratedRegex("^(0[0-9]{9}|[+][1-9][0-9]{8,14})$")]
    private static partial Regex Pattern();

    /// <summary>Removes spaces, dashes and brackets. Empty text becomes null.</summary>
    public static string? Clean(string? text) =>
        TextInput.Clean(text?.Replace(" ", "").Replace("-", "").Replace("(", "").Replace(")", ""));

    /// <summary>True when the number follows the rules.</summary>
    public static bool IsValid(string? text) => Clean(text) is string phone && Pattern().IsMatch(phone);
}

/// <summary>Put [ValidPhone] on a phone number. Empty is allowed; add [Required] when it is needed.</summary>
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter)]
public sealed class ValidPhoneAttribute : ValidationAttribute
{
    /// <summary>True for an empty box or a good phone number.</summary>
    public override bool IsValid(object? value) =>
        string.IsNullOrWhiteSpace(value as string) || PhoneNumber.IsValid((string)value);

    public override string FormatErrorMessage(string name) => PhoneNumber.Message;
}
