namespace LearnX.Api.Modules.Courses;

/// <summary>The Leitner method: cards you know come back later, cards you forget come back soon.</summary>
public static class Leitner
{
    /// <summary>How many days to wait in each box. Known cards come back later.</summary>
    public static readonly int[] Days = [0, 1, 3, 7, 14];

    /// <summary>Which box the card goes to after this answer, and when it comes back.</summary>
    public static (int Box, DateTime NextDue) Next(int box, string rating, DateTime now)
    {
        var newBox = rating switch
        {
            "AGAIN" => 0,
            "HARD" => Math.Max(box - 1, 0),
            "GOOD" => Math.Min(box + 1, 4),
            "EASY" => Math.Min(box + 2, 4),
            _ => box,
        };
        var due = rating == "AGAIN" ? now.AddMinutes(10) : now.AddDays(Days[newBox] == 0 ? 1 : Days[newBox]);
        return (newBox, due);
    }
}
