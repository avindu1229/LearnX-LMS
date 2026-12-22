using LearnX.Api.Common.Files;

namespace LearnX.Api.Modules.Courses;

/// <summary>Saves the text sections of a material in the database, so it can be searched.</summary>
public sealed class MaterialIndexer(NpgsqlDataSource db, IFileStorage files, ILogger<MaterialIndexer> logger)
{
    /// <summary>Reads the text of a material and saves it in small parts, so the search can find it.</summary>
    public async Task IndexAsync(int materialId)
    {
        await using var conn = await db.OpenConnectionAsync();
        var m = await conn.QuerySingleOrDefaultAsync<(
            int CourseId, int TopicId, string Kind, int? FileId, string? NoteText
        )>(
            "SELECT course_id, topic_id, kind, file_id, note_text FROM course_materials WHERE id = @materialId",
            new { materialId }
        );
        if (m == default)
            return;

        var (status, sections) = await ReadTextAsync(materialId, m.Kind, m.FileId, m.NoteText);

        await using var tx = await conn.BeginTransactionAsync();
        await conn.ExecuteAsync(
            "DELETE FROM material_sections WHERE material_id = @materialId",
            new { materialId },
            tx
        );
        var n = 0;
        foreach (var s in sections.Take(2000))
            await conn.ExecuteAsync(
                """
                INSERT INTO material_sections (material_id, course_id, topic_id, page_number, section_no,
                    section_text)
                VALUES (@materialId, @CourseId, @TopicId, @PageNumber, @no, @Text)
                """,
                new
                {
                    materialId,
                    m.CourseId,
                    m.TopicId,
                    s.PageNumber,
                    no = ++n,
                    s.Text,
                },
                tx
            );
        await conn.ExecuteAsync(
            "UPDATE course_materials SET text_status = @status WHERE id = @materialId",
            new { status, materialId },
            tx
        );
        await tx.CommitAsync();
    }

    /// <summary>Reads the text of a note or a file. Status: INDEXED (has text), NO_TEXT, or FAILED (file could not be read).</summary>
    private async Task<(string Status, IReadOnlyList<TextSection> Sections)> ReadTextAsync(
        int materialId, string kind, int? file, string? note
    )
    {
        IReadOnlyList<TextSection> sections = [];
        try
        {
            if (kind == "NOTE" && note is not null)
                sections = TextExtractor.FromNote(note);
            else if (kind == "FILE" && file is int fileId && await files.OpenAsync(fileId) is { } opened)
            {
                await using var stream = opened.Content;
                sections = TextExtractor.FromFile(stream, opened.Info.OriginalName);
            }
            return (sections.Count > 0 ? "INDEXED" : "NO_TEXT", sections);
        }
        catch (Exception e)
        {
            // Only the id is logged, never the content of the file.
            logger.LogWarning(e, "Text extraction failed for material {MaterialId}", materialId);
            return ("FAILED", sections);
        }
    }
}
