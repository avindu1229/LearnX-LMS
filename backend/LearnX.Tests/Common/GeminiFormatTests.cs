using System.Text.Json;
using LearnX.Api.Common.Ai;

namespace LearnX.Tests.Common;

/// <summary>Checks how requests are written for Gemini and how its answers are read. The real AI is not called.</summary>
public class GeminiFormatTests
{
    [Fact]
    public void Gemini_body_uses_system_instruction_and_json_mode()
    {
        var body = GeminiFormat.BuildBody(
            "gemini-2.5-flash-lite",
            new AiRequest(AiFeature.Practice, "rules", "make 3", JsonOutput: true, MaxOutputTokens: 500)
        );
        Assert.Equal("rules", body["systemInstruction"]!["parts"]![0]!["text"]!.GetValue<string>());
        Assert.Equal("application/json", body["generationConfig"]!["responseMimeType"]!.GetValue<string>());
        Assert.Equal(500, body["generationConfig"]!["maxOutputTokens"]!.GetValue<int>());
    }

    [Fact]
    public void Gemma_body_puts_rules_in_the_message()
    {
        var body = GeminiFormat.BuildBody(
            "gemma-3-27b-it",
            new AiRequest(AiFeature.Tutor, "rules", "hi", JsonOutput: true)
        );
        Assert.Null(body["systemInstruction"]);
        Assert.Null(body["generationConfig"]!["responseMimeType"]);
        Assert.StartsWith("rules", body["contents"]![0]!["parts"]![0]!["text"]!.GetValue<string>());
    }

    [Fact]
    public void Gemini_answer_text_is_read_and_code_fences_removed()
    {
        using var doc = JsonDocument.Parse(
            """
            {"candidates":[{"content":{"parts":[{"text":"```json\n{\"a\":1}\n```"}]}}],
             "usageMetadata":{"promptTokenCount":10,"candidatesTokenCount":5}}
            """
        );
        Assert.Equal("{\"a\":1}", GeminiFormat.ReadText(doc.RootElement));
    }

    [Fact]
    public void Blocked_gemini_answer_is_reported_as_unavailable()
    {
        using var doc = JsonDocument.Parse("""{"promptFeedback":{"blockReason":"SAFETY"}}""");
        Assert.Throws<AiUnavailableException>(() => GeminiFormat.ReadText(doc.RootElement));
    }
}
