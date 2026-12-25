namespace LearnX.Api.Modules.Courses;

/// <summary>Saves a new material in the database.</summary>
public sealed class MaterialSaver(NpgsqlDataSource db)
{
    /// <summary>Saves a new material and returns its id. Links have no text, so they are never searched.</summary>
    public async Task<int> AddAsync(int courseId, MaterialForm form, string kind, int? fileId, int me)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int>(
            """
            INSERT INTO course_materials (course_id, topic_id, title, description, kind, file_id, note_text,
                url, language, status, text_status, uploaded_by, published_at,
                is_paper, lesson_date)
            VALUES (@courseId, @TopicId, @Title, @Description, @kind, @fileId, @note, @url, @Language, @status,
                    CASE WHEN @kind IN ('LINK', 'VIDEO') THEN 'NO_TEXT' ELSE 'PENDING' END, @me,
                        CASE WHEN @status = 'PUBLISHED' THEN now() END,
                    @isPaper, COALESCE(@LessonDate, (now() AT TIME ZONE 'Asia/Colombo')::date))
            RETURNING id
            """,
            new
            {
                courseId,
                form.TopicId,
                Title = form.Title.Trim(),
                Description = TextInput.Clean(form.Description),
                kind,
                fileId,
                note = kind == "NOTE" ? form.Text!.Trim() : null,
                url = kind is "LINK" or "VIDEO" ? form.Url!.Trim() : null,
                form.Language,
                status = form.Publish ? "PUBLISHED" : "DRAFT",
                me,
                isPaper = form.IsPaper && kind != "VIDEO",
                form.LessonDate,
            }
        );
    }
}
