namespace LearnX.Api.Modules.Engagement;

/// <summary>The bank account that students pay into. It comes from the .env file.</summary>
public sealed class BankDetails(IConfiguration config)
{
    /// <summary>Reads the bank account from .env.</summary>
    public object Bank() =>
        new
        {
            bankName = config["PAYMENT_BANK_NAME"] ?? "Bank of Ceylon",
            accountName = config["PAYMENT_ACCOUNT_NAME"] ?? "LearnX Education (Pvt) Ltd",
            accountNumber = config["PAYMENT_ACCOUNT_NUMBER"] ?? "0000 0000 0000",
            branch = config["PAYMENT_BRANCH"] ?? "Colombo",
        };
}
