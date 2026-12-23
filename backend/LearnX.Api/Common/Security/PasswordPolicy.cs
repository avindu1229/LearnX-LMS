using System.ComponentModel.DataAnnotations;
using System.Text;

namespace LearnX.Api.Common.Security;

/// <summary>
/// 8–72 characters (bcrypt ignores anything past 72 bytes), with at least one letter and one digit.
/// Put [StrongPassword] on any request property that sets a new password.
/// </summary>
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter)]
public sealed class StrongPasswordAttribute : ValidationAttribute
{
    /// <summary>True when the password follows all rules.</summary>
    public override bool IsValid(object? value) => value is string s && PasswordPolicy.IsValid(s);

    public override string FormatErrorMessage(string name) => PasswordPolicy.Message;
}

/// <summary>The rules for a strong password.</summary>
public static class PasswordPolicy
{
    public const string Message = "Password must be 8–72 characters and include at least one letter and one number.";

    public static bool IsValid(string password) =>
        password.Length >= 8
        && Encoding.UTF8.GetByteCount(password) <= 72
        && password.Any(char.IsLetter)
        && password.Any(char.IsDigit);
}
