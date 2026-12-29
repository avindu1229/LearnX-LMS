using System.Text.Json;
using System.Text.RegularExpressions;

namespace LearnX.Api.Common.Ai;

/// <summary>
/// A pretend AI with fixed answers: used when GEMINI_API_KEY is empty or AI_PROVIDER=mock.
/// Free, instant and works with no internet, so it is perfect for development, tests and a demo
/// when the Wi-Fi fails. Every JSON answer has the shape the module expects.
/// </summary>
public sealed class MockAiProvider : IAiProvider
{
    public const string ModelName = "mock";
    public string Name => "mock";

    /// <summary>Returns a ready sample answer after a short wait. No internet is needed.</summary>
    public Task<AiResult> GenerateAsync(AiRequest request, CancellationToken ct = default) =>
        Task.FromResult(new AiResult(Answer(request), ModelName, false, 0, 0));

    /// <summary>The tutor names note [1] when it got notes to read, like the real AI does.</summary>
    private static string Answer(AiRequest request) =>
        request.Feature == AiFeature.Tutor && request.UserPrompt.Contains("<reference>")
            ? "Your notes explain this [1].\n\n" + SampleFor(request.Feature, false)
            : request.Feature == AiFeature.QuestionDraft && request.JsonOutput
                ? QuestionDraftAnswer(request.UserPrompt)
            : SampleFor(request.Feature, request.JsonOutput);

    /// <summary>Builds a small, deterministic question set from the M3 request prompt.</summary>
    private static string QuestionDraftAnswer(string prompt)
    {
        var match = Regex.Match(
            prompt,
            "Write\\s+(?<count>\\d+)\\s+.+?\\s+(?<type>.+?)\\s+questions about\\s+\"(?<topic>[^\"]+)\"",
            RegexOptions.IgnoreCase | RegexOptions.CultureInvariant
        );
        var count = match.Success && int.TryParse(match.Groups["count"].Value, out var parsedCount)
            ? Math.Clamp(parsedCount, 1, 10)
            : 5;
        var topic = match.Success ? match.Groups["topic"].Value.Trim() : "General knowledge";
        var requestedType = match.Success ? match.Groups["type"].Value.Trim().ToUpperInvariant() : "MIXED";
        string[] types = requestedType switch
        {
            "MCQ" => ["MCQ"],
            "TRUE FALSE" or "TRUE_FALSE" => ["TRUE_FALSE"],
            "FILL BLANK" or "FILL_BLANK" => ["FILL_BLANK"],
            "SHORT ANSWER" or "SHORT_ANSWER" or "DESCRIPTIVE" => ["SHORT_ANSWER"],
            _ => ["MCQ", "TRUE_FALSE", "SHORT_ANSWER", "FILL_BLANK"],
        };
        var questions = Enumerable.Range(0, count)
            .Select(i => QuestionFor(topic, types[i % types.Length], i))
            .ToArray();
        return JsonSerializer.Serialize(new { questions });
    }

    /// <summary>Returns a structurally valid M3 item, with examples tailored to Greetings.</summary>
    private static object QuestionFor(string topic, string type, int index)
    {
        var greetings = topic.Contains("greeting", StringComparison.OrdinalIgnoreCase);
        var concept = greetings ? "greetings" : topic;
        return type switch
        {
            "MCQ" => new
            {
                type,
                text = greetings
                    ? index % 2 == 0 ? "Which phrase is a polite greeting in English?" : "What can you say when you meet someone in the morning?"
                    : $"Which phrase is most closely related to {concept}?",
                options = greetings
                    ? new[]
                    {
                        new { text = "Good morning", isCorrect = true },
                        new { text = "Close the door", isCorrect = false },
                        new { text = "I am doing my homework", isCorrect = false },
                        new { text = "The book is blue", isCorrect = false },
                    }
                    : new[]
                    {
                        new { text = $"A phrase about {concept}", isCorrect = true },
                        new { text = "A phrase unrelated to the topic", isCorrect = false },
                        new { text = "A random number", isCorrect = false },
                        new { text = "A punctuation mark", isCorrect = false },
                    },
                explanation = greetings ? "Good morning is a polite English greeting." : $"The correct choice refers to {concept}.",
                marks = 1,
            },
            "TRUE_FALSE" => new
            {
                type,
                text = greetings ? "‘Hello’ is a greeting used when meeting someone." : $"This statement is about {concept}.",
                correctAnswer = "TRUE",
                explanation = greetings ? "Hello is a common English greeting." : $"The statement refers to {concept}.",
                marks = 1,
            },
            "FILL_BLANK" => new
            {
                type,
                text = greetings ? "Complete the greeting: Good ____!" : $"Complete the phrase about {concept}: {concept} is a ____.",
                acceptedAnswers = greetings ? new[] { "morning" } : new[] { concept },
                explanation = greetings ? "‘Good morning’ is a common greeting." : $"The topic is {concept}.",
                marks = 1,
            },
            _ => new
            {
                type = "SHORT_ANSWER",
                text = greetings ? "Write one polite greeting you can use when meeting someone." : $"Describe one important idea about {concept}.",
                modelAnswer = greetings ? "Hello. / Good morning." : $"One important idea is related to {concept}.",
                explanation = greetings ? "Accept a suitable polite English greeting." : $"A suitable answer describes {concept}.",
                marks = 1,
            },
        };
    }

    /// <summary>The sample answer for each feature.</summary>
    public static string SampleFor(AiFeature feature, bool json) =>
        (feature, json) switch
        {
            (AiFeature.Practice, true) => """
                {"questions":[
                  {"type":"MCQ","text":"Which gas do plants take in for photosynthesis?","options":[{"id":1,"text":"Oxygen"},{"id":2,"text":"Carbon dioxide"},{"id":3,"text":"Nitrogen"},{"id":4,"text":"Hydrogen"}],"correctAnswer":"2","explanation":"Plants use carbon dioxide and water to make glucose."},
                  {"type":"TRUE_FALSE","text":"Photosynthesis happens in the chloroplasts.","correctAnswer":"TRUE","explanation":"Chloroplasts contain chlorophyll, which captures light."},
                  {"type":"FILL_BLANK","text":"The green pigment in leaves is called ____.","correctAnswer":"chlorophyll","acceptedAnswers":["chlorophyll","chlorophyl"],"explanation":"Chlorophyll absorbs light energy."}
                ]}
                """,
            (AiFeature.Flashcards, true) => """
                {"cards":[
                  {"front":"What is photosynthesis?","back":"The process plants use to make food (glucose) from carbon dioxide and water using light energy."},
                  {"front":"Where does photosynthesis happen?","back":"In the chloroplasts of leaf cells."},
                  {"front":"What gas is released?","back":"Oxygen."}
                ]}
                """,
            (AiFeature.QuestionDraft, true) => """
                {"questions":[
                  {"type":"MCQ","text":"What is the unit of electric current?","options":[{"text":"Volt","isCorrect":false},{"text":"Ampere","isCorrect":true},{"text":"Ohm","isCorrect":false},{"text":"Watt","isCorrect":false}],"explanation":"Current is measured in amperes (A).","marks":1},
                  {"type":"TRUE_FALSE","text":"Resistance is measured in ohms.","correctAnswer":"TRUE","explanation":"The ohm (Ω) is the unit of resistance.","marks":1}
                ]}
                """,
            (AiFeature.StudyPlan, true) => """
                {"items":[
                  {"day":1,"topic":"Photosynthesis","task":"Re-read the notes and make 5 flashcards","minutes":30},
                  {"day":2,"topic":"Electricity","task":"Do 10 practice questions (easy)","minutes":25},
                  {"day":3,"topic":"Photosynthesis","task":"Review flashcards and try a medium practice set","minutes":30}
                ]}
                """,
            (AiFeature.Summary, true) =>
                """{"summary":"Plants make their own food by photosynthesis, using light, water and carbon dioxide.","keyPoints":["Happens in chloroplasts","Needs light energy","Releases oxygen"]}""",
            (_, true) => """{"answer":"This is a sample answer from the mock AI.","sources":[1]}""",
            (AiFeature.AskCourse, false) =>
                "**Photosynthesis** is how plants make their own food using light energy, water and carbon dioxide [1].\n\n"
                    + "_(Sample answer from the mock AI. Add a GEMINI_API_KEY for real answers.)_",
            (AiFeature.Summary, false) =>
                "- Plants make food by photosynthesis.\n- It needs light, water and carbon dioxide.\n- Oxygen is released.\n\n_(Mock AI summary.)_",
            _ =>
                "Great question! Here is a simple explanation:\n\n1. Break the problem into small steps.\n2. Check each step with an example.\n\n"
                    + "_(Sample answer from the mock AI. Add a GEMINI_API_KEY for real answers.)_",
        };
}
