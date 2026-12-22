using System.Text.Json;

namespace LearnX.Api.Common.Web;

/// <summary>One shared JSON setting, so JSON saved in the database looks the same as JSON sent to the browser.</summary>
public static class WebJson
{
    public static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);
}
