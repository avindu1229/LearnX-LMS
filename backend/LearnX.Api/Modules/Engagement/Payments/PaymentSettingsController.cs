using LearnX.Api.Common.Activity;

namespace LearnX.Api.Modules.Engagement;

/// <summary>Where students pay and where they send the slip. Everybody who is signed in reads it, only an admin changes it.</summary>
[ApiController]
[Route("api")]
public sealed class PaymentSettingsController(PaymentSettingsStore settings, IActivityLogger activity) : ControllerBase
{
    /// <summary>GET /api/payments/bank-details.</summary>
    [HttpGet("payments/bank-details")]
    [Authorize]
    public async Task<IActionResult> Read() => Ok(await settings.ReadAsync());

    /// <summary>PUT /api/admin/payment-settings. The change is written in the activity log.</summary>
    [HttpPut("admin/payment-settings")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Save(PaymentSettings input)
    {
        await settings.SaveAsync(input);
        var me = User.GetUserId();
        await activity.LogAsync(me, "PAYMENT_SETTINGS", "Changed the bank account or the WhatsApp number", me);
        return Ok(await settings.ReadAsync());
    }
}
