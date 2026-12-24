namespace LearnX.Api.Modules.Engagement;

/// <summary>Makes a phone number ready for a WhatsApp link. WhatsApp needs the country code.</summary>
public static class WhatsAppNumber
{
    /// <summary>0771234567 becomes +94771234567 (Sri Lanka). A number with + stays the same. Empty becomes null.</summary>
    public static string? Clean(string? phone)
    {
        var clean = PhoneNumber.Clean(phone);
        return clean is not null && clean.StartsWith('0') ? "+94" + clean[1..] : clean;
    }
}
