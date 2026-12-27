using System.Net;

namespace LearnX.Api.Common.Email;

/// <summary>How a notification looks as an email: the LearnX name, a title, the message and a button.</summary>
public static class EmailTemplates
{
    /// <summary>The email subject. A subject must be one line.</summary>
    public static string Subject(string title) => "LearnX: " + title.ReplaceLineEndings(" ").Trim();

    /// <summary>The HTML of the email. All texts are encoded, so nobody can put their own HTML in it.</summary>
    public static string Notification(string title, string message, string? link, string baseUrl)
    {
        var text = WebUtility.HtmlEncode(message).ReplaceLineEndings("<br>");
        return $"""
            <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1f2937">
              <p style="font-size:20px;font-weight:bold;color:#3b5bdb;margin:0 0 16px">LearnX</p>
              <h1 style="font-size:18px;margin:0 0 8px">{WebUtility.HtmlEncode(title)}</h1>
              <p style="line-height:1.5;margin:0 0 20px">{text}</p>
              {Button(link, baseUrl)}
              <p style="font-size:12px;color:#6b7280">You can choose your emails in LearnX: Notifications, Settings.</p>
            </div>
            """;
    }

    /// <summary>The button. Only for pages inside LearnX, so the link always starts with one "/".</summary>
    private static string Button(string? link, string baseUrl)
    {
        if (link is null || !link.StartsWith('/') || link.StartsWith("//"))
            return "";
        var url = WebUtility.HtmlEncode(baseUrl.TrimEnd('/') + link);
        return $"""
            <p><a href="{url}" style="background:#3b5bdb;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none">Open LearnX</a></p>
            """;
    }
}
