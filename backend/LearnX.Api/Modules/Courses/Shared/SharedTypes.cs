namespace LearnX.Api.Modules.Courses;

// Small types that many Module 2 files use.

public sealed record PersonRef(int Id, string FullName);

public sealed record SubjectRef(int Id, string Name);

public static class Lang
{
    public const string Pattern = "^(EN|SI|BI)$";
    public const string Message = "Language must be EN, SI or BI.";

    public static string Name(string code) =>
        code switch
        {
            "SI" => "Sinhala",
            "BI" => "Singlish (Sinhala mixed with English)",
            _ => "English",
        };
}
