using LearnX.Api.Modules.Engagement;

namespace LearnX.Tests.Modules;

/// <summary>WhatsApp links need the country code in front of the number.</summary>
public class WhatsAppNumberTests
{
    [Theory]
    [InlineData("0700000000", "+94700000000")]
    [InlineData("070 000-0000", "+94700000000")]
    [InlineData("+94700000000", "+94700000000")]
    [InlineData("+447000000000", "+447000000000")]
    [InlineData("", null)]
    [InlineData(null, null)]
    public void AddsTheCountryCode(string? typed, string? expected) =>
        Assert.Equal(expected, WhatsAppNumber.Clean(typed));
}
