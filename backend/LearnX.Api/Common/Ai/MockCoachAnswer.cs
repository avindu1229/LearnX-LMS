namespace LearnX.Api.Common.Ai;

/// <summary>
/// The study coach answer of the pretend AI. It repeats the facts that Module 4 sent,
/// so a demo without a Gemini key still shows the student's real numbers.
/// </summary>
public static class MockCoachAnswer
{
    /// <summary>Writes a short answer from the facts in the prompt.</summary>
    public static string From(string prompt)
    {
        var results = Fact(prompt, "Recent exam results: ");
        var topics = Fact(prompt, "Topic performance: ");
        var exams = Fact(prompt, "Upcoming exams: ");
        var lines = new List<string>();
        if (results.Length > 0)
            lines.Add($"- Your newest result is **{results[^1]}**.");
        if (topics.Length > 0)
            lines.Add($"- Start with **{topics[0]}**. Read the notes, then do 5 easy practice questions.");
        if (topics.Length > 1)
            lines.Add($"- Your best topic is **{topics[^1]}**. A short review each week is enough.");
        if (exams.Length > 0)
            lines.Add($"- Your next exam is **{exams[0]}**. Follow your study plan until then.");
        if (lines.Count == 0)
            lines.Add("- You have no exam results yet. Try a practice set to get started.");
        return "Here is what your numbers say:\n\n"
            + string.Join("\n", lines)
            + "\n\nSample answer from the mock AI. Add a GEMINI_API_KEY for real answers.";
    }

    /// <summary>Finds the line that starts with this name and splits it at each ";".</summary>
    private static string[] Fact(string prompt, string name)
    {
        var line = prompt.Split('\n').FirstOrDefault(l => l.StartsWith(name, StringComparison.Ordinal));
        return line is null ? [] : line[name.Length..].Split("; ", StringSplitOptions.RemoveEmptyEntries);
    }
}
