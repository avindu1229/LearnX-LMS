namespace LearnX.Api.Common.Security;

/// <summary>bcrypt password hashing (the M1 spec asks for Argon2id or bcrypt).</summary>
public static class PasswordHasher
{
    private const int WorkFactor = 12;

    public static string Hash(string password) => BCrypt.Net.BCrypt.HashPassword(password, WorkFactor);

    public static bool Verify(string password, string hash) => BCrypt.Net.BCrypt.Verify(password, hash);

    /// <summary>Used when the email is unknown, so a wrong email takes as long as a wrong password.</summary>
    public static readonly string DummyHash = Hash(Guid.NewGuid().ToString());
}
