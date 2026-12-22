using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Assessment;

// What the browser sends while a student writes an exam.

public sealed record AnswerInput(int? OptionId, [StringLength(10_000)] string? Text, bool? Flagged);

public sealed record ClientEvent([Required] string Type, int? QuestionId, DateTime? At);

public sealed record EventsInput([Required, MaxLength(50)] ClientEvent[] Events);
