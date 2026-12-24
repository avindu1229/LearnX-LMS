namespace LearnX.Api.Modules.Courses;

/// <summary>What is still inside a topic. Lessons that the lecturer removed do not count.</summary>
public sealed record TopicContent(int Lessons, int Questions, int SharedSets, int StudentSets, int Practices)
{
    /// <summary>Counts everything that would be lost with the topic.</summary>
    public const string CountSql = """
        SELECT (SELECT count(*)::int FROM course_materials WHERE topic_id = @topicId AND status <> 'ARCHIVED') AS lessons,
            (SELECT count(*)::int FROM questions WHERE topic_id = @topicId) AS questions,
            (SELECT count(*)::int FROM flashcard_sets WHERE topic_id = @topicId AND visibility = 'SHARED') AS shared_sets,
            (SELECT count(*)::int FROM flashcard_sets WHERE topic_id = @topicId AND visibility = 'PRIVATE') AS student_sets,
            (SELECT count(*)::int FROM practice_sets WHERE topic_id = @topicId) AS practices
        """;

    /// <summary>Tells the lecturer exactly what is inside and where it is. Null when the topic is empty.</summary>
    public string? Problem()
    {
        var inside = new List<string>();
        Add(inside, Lessons, "lesson", "in this month");
        Add(inside, Questions, "question", "in the Question bank (archived ones too)");
        Add(inside, SharedSets, "flashcard set", "on the AI flashcards page");
        Add(inside, StudentSets, "private flashcard set", "that belongs to students");
        Add(inside, Practices, "practice test", "that students did");
        return inside.Count == 0
            ? null
            : $"This topic cannot be deleted. It has {string.Join(", ", inside)}. You can rename the topic and use it again.";
    }

    /// <summary>Adds a part such as "2 lessons in this month", but only when there is something.</summary>
    private static void Add(List<string> inside, int count, string name, string place)
    {
        if (count > 0)
            inside.Add($"{count} {name}{(count == 1 ? "" : "s")} {place}");
    }
}
