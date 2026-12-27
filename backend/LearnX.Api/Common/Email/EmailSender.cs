using System.Net.Mail;

namespace LearnX.Api.Common.Email;

/// <summary>Sends emails. The rest of the app only knows this interface, not how the mail is really sent.</summary>
public interface IEmailSender
{
    /// <summary>Sends one email. The body is plain text, or HTML when html is true.</summary>
    Task SendAsync(string to, string subject, string body, bool html = false);
}

/// <summary>
/// Sends email over SMTP. In Docker the SMTP server is Mailpit, which catches
/// every message so you can read it at http://localhost:8025 (nothing really leaves your PC).
/// </summary>
public sealed class SmtpEmailSender(IConfiguration config, ILogger<SmtpEmailSender> logger) : IEmailSender
{
    public async Task SendAsync(string to, string subject, string body, bool html = false)
    {
        var host = config["SMTP_HOST"];
        if (string.IsNullOrEmpty(host))
        {
            // Never log the body: it can contain a password-reset link.
            logger.LogWarning("SMTP_HOST is not set; email \"{Subject}\" was not sent.", subject);
            return;
        }

        try
        {
            using var client = new SmtpClient(host, int.Parse(config["SMTP_PORT"] ?? "1025"));
            var from = config["SMTP_FROM"] ?? "no-reply@learnx.local";
            using var message = new MailMessage(from, to, subject, body) { IsBodyHtml = html };
            await client.SendMailAsync(message);
        }
        catch (Exception e)
            when (e is SmtpException or IOException or System.Net.Sockets.SocketException or InvalidOperationException)
        {
            // Never log the body: it can contain a password-reset link.
            logger.LogError("Could not send email \"{Subject}\": {Error}. Is Mailpit running?", subject, e.Message);
        }
    }
}
