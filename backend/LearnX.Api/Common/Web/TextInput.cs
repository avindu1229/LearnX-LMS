namespace LearnX.Api.Common.Web;

/// <summary>Small helper for text that people type into forms.</summary>
public static class TextInput
{
    /// <summary>Removes spaces around the text. Empty text becomes null, so the database never stores "".</summary>
    public static string? Clean(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
