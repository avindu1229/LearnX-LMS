using LearnX.Api.Common.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LearnX.Api.Modules.Engagement;

[ApiController]
[Route("api/gamification")]
[Authorize]
public sealed class GamificationController(IGamificationService gamification) : ControllerBase
{
    [HttpGet("me")]
    [Authorize(Roles = Roles.Student)]
    public Task<GamificationSummary> Me() =>
        gamification.GetSummaryAsync(User.GetUserId());

    [HttpPost("check-in")]
    [Authorize(Roles = Roles.Student)]
    public Task<CheckInResult> CheckIn() =>
        gamification.DailyCheckInAsync(User.GetUserId());

    [HttpGet("leaderboard")]
    [Authorize(Roles = Roles.StudentOrLecturer)]
    public Task<LeaderboardResponse> Leaderboard([FromQuery] int limit = 20) =>
        gamification.GetLeaderboardAsync(User.GetUserId(), limit);
}
