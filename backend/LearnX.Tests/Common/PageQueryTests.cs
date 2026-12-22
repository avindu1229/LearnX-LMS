using System.ComponentModel.DataAnnotations;
using LearnX.Api.Common.Web;

namespace LearnX.Tests.Common;

/// <summary>Checks how lists are cut into pages.</summary>
public class PageQueryTests
{
    [Fact]
    public void Defaults_are_page_1_with_20_items()
    {
        var q = new PageQuery();
        Assert.Equal(0, q.Offset);
        Assert.Equal(20, q.Limit);
    }

    [Fact]
    public void Page_3_skips_the_first_two_pages() =>
        Assert.Equal(40, new PageQuery { Page = 3, PageSize = 20 }.Offset);

    [Theory]
    [InlineData(0, 20, false)]
    [InlineData(1, 0, false)]
    [InlineData(1, 101, false)]
    [InlineData(1, 100, true)]
    public void Limits_are_checked(int page, int pageSize, bool valid)
    {
        var q = new PageQuery { Page = page, PageSize = pageSize };
        Assert.Equal(
            valid,
            Validator.TryValidateObject(q, new ValidationContext(q), null, validateAllProperties: true)
        );
    }
}
