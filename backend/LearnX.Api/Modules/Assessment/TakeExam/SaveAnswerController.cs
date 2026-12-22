namespace LearnX.Api.Modules.Assessment;

/// <summary>Saves one answer while the student writes the exam (autosave).</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = Roles.Student)]
public sealed class SaveAnswerController(AttemptAccess attemptAccess, AttemptCloser attemptCloser, NpgsqlDataSource db)
    : ControllerBase
{
    /// <summary>Saves one answer while the student writes.</summary>
    [HttpPut("attempts/{attemptId:int}/answers/{questionId:int}")]
    public async Task<IActionResult> SaveAnswer(int attemptId, int questionId, AnswerInput input)
    {
        var attempt = await attemptAccess.OwnAttemptAsync(attemptId, User);
        if (attempt is null)
            return NotFound();
        if (
            attempt.Status != "IN_PROGRESS"
            || DateTime.UtcNow > attempt.ExpiresAt.AddSeconds(AttemptCloser.GraceSeconds)
        )
        {
            await attemptCloser.RefreshAsync(attempt);
            return this.Error(
                409, "This attempt is closed. Your saved answers were submitted.",
                ErrorCodes.AttemptClosed
            );
        }
        if (!AssessmentStore.QuestionOrder(attempt).Contains(questionId))
            return NotFound();

        await using var conn = await db.OpenConnectionAsync();
        var current = await AnswerStore.LoadSavedAnswerAsync(conn, attemptId, questionId);
        var allowedOptions = AssessmentStore.OptionOrder(attempt).GetValueOrDefault(questionId, []);
        var (optionId, text, error) = ReadAnswer(input, current, allowedOptions);
        if (error is not null)
            return this.Error(400, error);

        var answering = input.OptionId is not null || input.Text is not null;
        var updated = new SavedAnswer(current.Type, optionId, text, input.Flagged ?? current.Flagged);
        var savedAt = await AnswerStore.StoreAnswerAsync(conn, attemptId, questionId, current, updated, answering);
        return Ok(new { savedAt });
    }

    /// <summary>
    /// Checks the answer for its question type. Returns the option and text to save, or an error message.
    /// When only the flag changes, the old answer is kept.
    /// </summary>
    private static (int? OptionId, string? Text, string? Error) ReadAnswer(
        AnswerInput input, SavedAnswer current, List<int> allowedOptions
    )
    {
        if (input.OptionId is null && input.Text is null)
            return (current.OptionId, current.Text, null);
        switch (current.Type)
        {
            case "MCQ":
                return input.OptionId is { } option && allowedOptions.Contains(option)
                    ? (option, null, null)
                    : (null, null, "Choose one of the options.");
            case "TRUE_FALSE":
                var answer = input.Text?.Trim().ToUpperInvariant();
                return answer is "TRUE" or "FALSE"
                    ? (current.OptionId, answer, null)
                    : (null, null, "Choose True or False.");
            default:
                return (current.OptionId, string.IsNullOrWhiteSpace(input.Text) ? null : input.Text, null);
        }
    }
}
