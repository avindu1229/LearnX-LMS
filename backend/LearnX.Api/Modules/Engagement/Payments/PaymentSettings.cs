using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Engagement;

/// <summary>The bank account that students pay into, and the WhatsApp number for the slips. Empty until an admin fills it in.</summary>
public sealed record PaymentSettings
{
    [ValidPhone]
    public string? WhatsappNumber { get; init; }

    [StringLength(100)]
    public string? BankName { get; init; }

    [StringLength(100)]
    public string? AccountName { get; init; }

    [StringLength(40)]
    public string? AccountNumber { get; init; }

    [StringLength(100)]
    public string? Branch { get; init; }
}

/// <summary>Reads and saves the payment settings.</summary>
public sealed class PaymentSettingsStore(NpgsqlDataSource db)
{
    /// <summary>The settings of today.</summary>
    public async Task<PaymentSettings> ReadAsync()
    {
        await using var conn = await db.OpenConnectionAsync();
        return await conn.QuerySingleAsync<PaymentSettings>(
            "SELECT whatsapp_number, bank_name, account_name, account_number, branch FROM payment_settings"
        );
    }

    /// <summary>Saves new settings. An empty box is saved as empty.</summary>
    public async Task SaveAsync(PaymentSettings input)
    {
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(
            """
            UPDATE payment_settings SET whatsapp_number = @phone, bank_name = @bank, account_name = @name,
                account_number = @number, branch = @branch, updated_at = now()
            """,
            new
            {
                phone = WhatsAppNumber.Clean(input.WhatsappNumber),
                bank = TextInput.Clean(input.BankName),
                name = TextInput.Clean(input.AccountName),
                number = TextInput.Clean(input.AccountNumber),
                branch = TextInput.Clean(input.Branch),
            }
        );
    }
}
