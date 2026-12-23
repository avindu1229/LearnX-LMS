namespace LearnX.Api.Modules.Courses;

/// <summary>The SQL that says what a material is, and that counts tutes, papers and recordings. Used by classes and months.</summary>
public static class LessonCounts
{
    /// <summary>The type of a material `m`: a recording, a paper, or else a tute.</summary>
    public const string TypeOf =
        "CASE WHEN m.kind = 'VIDEO' THEN 'RECORDING' WHEN m.is_paper THEN 'PAPER' ELSE 'TUTE' END";

    /// <summary>
    /// The four numbers. A student (@studentId) sees only published materials.
    /// Add a WHERE for the topics `t` that belong to the class or the month.
    /// </summary>
    public const string Select = $"""
        SELECT count(*) FILTER (WHERE {TypeOf} = 'TUTE')::int AS tutes,
            count(*) FILTER (WHERE {TypeOf} = 'PAPER')::int AS papers,
            count(*) FILTER (WHERE {TypeOf} = 'RECORDING')::int AS recordings,
            count(*) FILTER (WHERE m.status = 'DRAFT')::int AS drafts
        FROM course_topics t JOIN course_materials m ON m.topic_id = t.id
            AND (m.status = 'PUBLISHED' OR (@studentId::int IS NULL AND m.status = 'DRAFT'))
        """;
}
