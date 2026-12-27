namespace LearnX.Api.Modules.Engagement;

/// <summary>Reads what happened with one payment, oldest first.</summary>
public static class PaymentHistoryReader
{
    /// <summary>The steps of the payment: what, who, when and why.</summary>
    public static async Task<IEnumerable<object>> HistoryAsync(NpgsqlConnection conn, int paymentId)
    {
        var rows = await conn.QueryAsync<(string Action, string By, DateTime At, string? Reason)>(
            """
            SELECT h.action, u.full_name, h.at, h.reason FROM payment_history h
            JOIN users u ON u.id = h.by_user WHERE h.payment_id = @paymentId ORDER BY h.at, h.id
            """,
            new { paymentId }
        );
        return rows.Select(h => new { action = h.Action, by = h.By, at = h.At, reason = h.Reason });
    }
}
