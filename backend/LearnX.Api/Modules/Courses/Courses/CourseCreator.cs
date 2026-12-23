namespace LearnX.Api.Modules.Courses;

/// <summary>Saves a lecturer's place in a course. The title and the code are made here, so the admin types less.</summary>
public sealed class CourseCreator(NpgsqlDataSource db)
{
    /// <summary>Saves it as a draft with its classes. Null when the lecturer already teaches this course and grade.</summary>
    public async Task<int?> CreateAsync(AssignLecturerInput input, string subjectName)
    {
        await using var conn = await db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        // Only one admin at a time, so two courses never get the same code.
        await conn.ExecuteAsync("LOCK TABLE courses IN SHARE ROW EXCLUSIVE MODE", transaction: tx);
        var id = await conn.ExecuteScalarAsync<int?>(
            """
            INSERT INTO courses (subject_id, lecturer_id, course_code, title, description, grade, status)
            SELECT @SubjectId, @LecturerId, @code, @title, @Description, @Grade::smallint, 'DRAFT'
            WHERE NOT EXISTS (SELECT 1 FROM courses WHERE subject_id = @SubjectId
                AND lecturer_id = @LecturerId AND grade IS NOT DISTINCT FROM @Grade::smallint)
            RETURNING id
            """,
            new
            {
                input.SubjectId,
                input.LecturerId,
                code = await NextCodeAsync(conn, tx, subjectName),
                title = input.Grade is int grade ? $"Grade {grade} {subjectName}" : subjectName,
                Description = TextInput.Clean(input.Description),
                input.Grade,
            },
            tx
        );
        if (id is null)
            return null;
        foreach (var kind in input.Classes.Distinct())
            await conn.ExecuteAsync(
                "INSERT INTO course_packages (course_id, kind, name) VALUES (@id, @kind, @name)",
                new { id, kind, name = ClassNames.All[kind] },
                tx
            );
        await tx.CommitAsync();
        return id;
    }

    /// <summary>The first free code: three letters of the course and a number, for example PHY-101.</summary>
    private static async Task<string> NextCodeAsync(NpgsqlConnection conn, NpgsqlTransaction tx, string subjectName)
    {
        var letters = new string(subjectName.Where(char.IsAsciiLetter).Take(3).ToArray()).ToUpperInvariant();
        var prefix = letters.Length == 3 ? letters : "CRS"; // for example a name in Sinhala
        const string sql = """
            SELECT @prefix || '-' || n FROM generate_series(101, 99999) AS n
            WHERE NOT EXISTS (SELECT 1 FROM courses WHERE lower(course_code) = lower(@prefix || '-' || n))
            ORDER BY n LIMIT 1
            """;
        return (await conn.ExecuteScalarAsync<string>(sql, new { prefix }, tx))!;
    }
}
