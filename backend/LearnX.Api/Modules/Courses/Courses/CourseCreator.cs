namespace LearnX.Api.Modules.Courses;

/// <summary>Saves a new course. A lecturer makes one for themselves, an admin makes one for a lecturer.</summary>
public sealed class CourseCreator(NpgsqlDataSource db)
{
    /// <summary>Saves the course as a draft with its main class, and gives its id. Null when the subject does not exist.</summary>
    public async Task<int?> CreateAsync(CourseInput input, int lecturerId)
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.ExecuteScalarAsync<int?>(
            """
            WITH new_course AS (
            INSERT INTO courses (subject_id, lecturer_id, course_code, title, description, grade, semester,
                academic_year, price_lkr, status)
            SELECT s.id, @lecturerId, upper(@Code), @Title, @Description, @Grade::smallint, @Semester,
                @AcademicYear, @PriceLkr, 'DRAFT'
            FROM subjects s WHERE s.id = @SubjectId
            RETURNING id),
            main_class AS (
            INSERT INTO course_packages (course_id, kind, name) SELECT id, 'MAIN', 'Main class' FROM new_course)
            SELECT id FROM new_course
            """,
            new
            {
                input.SubjectId,
                lecturerId,
                Code = input.CourseCode.Trim(),
                Title = input.Title.Trim(),
                Description = TextInput.Clean(input.Description),
                input.Grade,
                Semester = TextInput.Clean(input.Semester),
                AcademicYear = TextInput.Clean(input.AcademicYear),
                input.PriceLkr,
            }
        );
    }
}
