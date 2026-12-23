using LearnX.Api.Common.Web;

namespace LearnX.Tests.Common;

/// <summary>Checks which phone numbers are accepted.</summary>
public class PhoneNumberTests
{
    [Theory]
    [InlineData("0771234567", true)]
    [InlineData("077 123 4567", true)]
    [InlineData("+94 77-123-4567", true)]
    [InlineData("771234567", false)] // the 0 is missing
    [InlineData("07712345", false)] // too short
    [InlineData("077123456a", false)]
    [InlineData("", false)]
    public void Only_real_phone_numbers_are_valid(string text, bool expected) =>
        Assert.Equal(expected, PhoneNumber.IsValid(text));

    [Fact]
    public void Clean_removes_spaces_and_dashes() => Assert.Equal("+94771234567", PhoneNumber.Clean("+94 77-123 4567"));
}
