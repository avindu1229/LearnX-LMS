namespace LearnX.Api.Modules.Courses;

// Small types that many Module 2 files use.

public sealed record PersonRef(int Id, string FullName);

/// <summary>The id and name of a subject.</summary>
public sealed record SubjectRef(int Id, string Name);

/// <summary>The languages of the learning content: English, Sinhala, or both.</summary>
public static class Lang
{
    /// <summary>Used to check the input.</summary>
    public const string Pattern = "^(EN|SI|BI)$";
    public const string Message = "Language must be EN, SI or BI.";

    /// <summary>The language in words, for the AI.</summary>
    public static string Name(string code) =>
        code switch
        {
            "SI" => "Sinhala",
            "BI" => "Singlish (Sinhala mixed with English)",
            _ => "English",
        };
}
