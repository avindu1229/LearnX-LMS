using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Courses;

// What the browser sends for flashcards.

public sealed record CardInput(
    int? Id,
    [Required, StringLength(300, MinimumLength = 1)] string Front,
    [Required, StringLength(1000, MinimumLength = 1)] string Back
);

public sealed record GenerateFlashcardsInput(
    [Range(1, int.MaxValue)] int CourseId,
    [Range(1, int.MaxValue)] int TopicId,
    int? MaterialId,
    [Range(5, 20)] int Count,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [StringLength(150)] string? Title
);

public sealed record CreateFlashcardsInput(
    [Range(1, int.MaxValue)] int CourseId,
    [Range(1, int.MaxValue)] int TopicId,
    [Required, StringLength(150, MinimumLength = 2)] string Title,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [Required, MinLength(1), MaxLength(50)] CardInput[] Cards
);

public sealed record UpdateFlashcardsInput(
    [Required, StringLength(150, MinimumLength = 2)] string Title,
    [Required, RegularExpression(Lang.Pattern, ErrorMessage = Lang.Message)] string Language,
    [Required, MinLength(1), MaxLength(50)] CardInput[] Cards
);

public sealed record ReviewInput(
    [Range(1, int.MaxValue)] int CardId,
    [Required, RegularExpression("^(AGAIN|HARD|GOOD|EASY)$")] string Rating
);
