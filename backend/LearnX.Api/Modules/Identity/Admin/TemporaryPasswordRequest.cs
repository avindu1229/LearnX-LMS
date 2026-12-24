using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Modules.Identity;

/// <summary>The new temporary password that an admin gives to a lecturer.</summary>
public sealed record TemporaryPasswordRequest([Required, StrongPassword] string TemporaryPassword);
