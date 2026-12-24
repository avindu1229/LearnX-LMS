namespace LearnX.Api.Modules.Courses;

/// <summary>Puts the page of one month together: topics, tutes, papers, recordings and live classes.</summary>
public sealed class LessonsReader(TopicStore topicStore, MaterialStore materialStore, LiveClassStore liveClassStore)
{
    /// <summary>Reads one month. Without a class and a month it reads the lessons that are for every student.</summary>
    public async Task<LessonsPage> ReadAsync(
        CourseRow course, bool isOwner, int? studentId, PackageDto? inClass, MonthDto? month
    )
    {
        var isOpen = month?.IsOpen ?? true;
        var topics = (await topicStore.TopicsAsync(course.Id, studentId))
            .Where(topic => topic.PackageId == inClass?.Id && topic.Period == month?.Period)
            .ToList();
        var materials = await materialStore.OfMonthAsync(course.Id, inClass?.Id, month?.Period, studentId);
        var live = await liveClassStore.OfMonthAsync(course.Id, inClass?.Id, month?.Period, studentId);
        return new LessonsPage(
            inClass, month, course.ToSummary(), isOwner, isOpen, topics,
            materials.Select(m => isOpen ? m.ToDto(false) : m.ToClosedDto()).ToList(), live
        );
    }
}
