using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Engagement;

// What the browser sends for prices, the cart and payments.

public sealed record PricingInput(
    [Required, RegularExpression("^[0-9]{4}-(0[1-9]|1[0-2])$", ErrorMessage = "Use YYYY-MM.")] string Period,
    [Range(0, 10_000_000)] decimal Price
);

/// <summary>A changed price.</summary>
public sealed record PricingUpdate([Range(0, 10_000_000)] decimal Price, bool IsActive);

/// <summary>The price (one course, one month) to put in the cart.</summary>
public sealed record CartAdd([Range(1, int.MaxValue)] int PricingId);

/// <summary>Why the payment is rejected.</summary>
public sealed record RejectInput([Required, StringLength(500, MinimumLength = 5)] string Reason);

/// <summary>The bank slip upload with its details.</summary>
public sealed class SlipForm
{
    [Required]
    public IFormFile File { get; init; } = null!;

    [Required]
    public DateTime PaymentDate { get; init; }

    [Required, RegularExpression("^(BANK_TRANSFER|ONLINE_TRANSFER|CASH_DEPOSIT)$")]
    public string PaymentMethod { get; init; } = "";

    [Range(0, 10_000_000)]
    public decimal Amount { get; init; }

    [StringLength(300)]
    public string? Note { get; init; }
}
