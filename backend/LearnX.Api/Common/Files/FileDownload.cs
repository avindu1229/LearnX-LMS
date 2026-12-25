using Microsoft.Net.Http.Headers;

namespace LearnX.Api.Common.Files;

/// <summary>
/// Sends a stored file to the browser with safe headers:
///     var opened = await files.OpenAsync(fileId);
///     if (opened is null) return NotFound();
///     return this.FileResult(opened.Value.Content, opened.Value.Info);
/// PDFs and images open in the browser ("inline"); Word/PowerPoint/text files download ("attachment").
/// </summary>
public static class FileDownload
{
    /// <summary>Sends the file to the browser.</summary>
    public static IActionResult FileResult(this ControllerBase controller, Stream content, StoredFile info)
    {
        var inline = info.ContentType is "application/pdf" or "image/jpeg" or "image/png";
        var disposition = new ContentDispositionHeaderValue(inline ? "inline" : "attachment");
        disposition.SetHttpFileName(info.OriginalName); // safe for any characters, including Sinhala
        var headers = controller.Response.Headers;
        headers.ContentDisposition = disposition.ToString();
        headers.XContentTypeOptions = "nosniff"; // the browser must not guess another type
        return controller.File(content, info.ContentType, enableRangeProcessing: true);
    }
}
