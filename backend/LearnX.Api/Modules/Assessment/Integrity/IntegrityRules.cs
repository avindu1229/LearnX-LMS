namespace LearnX.Api.Modules.Assessment;

/// <summary>
/// Counts unusual exam behaviour. The result is only "Review recommended". It never says that a student cheated.
/// </summary>
public static class IntegrityRules
{
    /// <summary>Integrity: "review recommended" (never "cheated") when focus losses ≥ 5, changes ≥ 3 × questions, or ≥ 30% fast answers.</summary>
    public static (string Level, List<string> Reasons) Integrity(
        int focusLosses, int answerChanges, int fastAnswers, int questions, int answered
    )
    {
        var reasons = new List<string>();
        if (focusLosses >= 5)
            reasons.Add($"Left the exam window {focusLosses} times");
        if (questions > 0 && answerChanges >= 3 * questions)
            reasons.Add($"Changed answers {answerChanges} times");
        if (answered > 0 && fastAnswers * 10 >= answered * 3)
            reasons.Add($"{fastAnswers} answers saved within 5 seconds of opening the question");
        return (reasons.Count > 0 ? "REVIEW_RECOMMENDED" : "NORMAL", reasons);
    }

    /// <summary>
    /// Counts what the integrity rule needs from one attempt's events (ordered by time):
    /// focus losses, answer changes, answers saved within 5 seconds of viewing the question, answered questions and pauses over 5 minutes.
    /// </summary>
    public static (int FocusLosses, int AnswerChanges, int FastAnswers, int Answered, int LongPauses) CountEvents(
        IEnumerable<(string Type, int? QuestionId, DateTime At)> events
    )
    {
        int focus = 0,
            changes = 0,
            fast = 0,
            pauses = 0;
        var answered = new HashSet<int>();
        var lastView = new Dictionary<int, DateTime>();
        DateTime? previous = null;
        foreach (var (type, qid, at) in events.OrderBy(e => e.At))
        {
            if (previous is { } p && at - p > TimeSpan.FromMinutes(5))
                pauses++;
            previous = at;
            switch (type)
            {
                case "FOCUS_LOST":
                    focus++;
                    break;
                case "CHANGE":
                    changes++;
                    break;
                case "VIEW" when qid is { } v:
                    lastView[v] = at;
                    break;
                case "SAVE" when qid is { } s:
                    answered.Add(s);
                    if (lastView.TryGetValue(s, out var seen) && at - seen <= TimeSpan.FromSeconds(5))
                        fast++;
                    break;
            }
        }
        return (focus, changes, fast, answered.Count, pauses);
    }
}
